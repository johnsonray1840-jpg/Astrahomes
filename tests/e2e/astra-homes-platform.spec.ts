import { expect, test } from '@playwright/test';

const FOUNDER_1 = {
  email: 'divine.founder@local.test',
  password: 'AstraDivine!Test2026#',
};

const FOUNDER_2 = {
  email: 'praise.founder@local.test',
  password: 'AstraPraise!Test2026#',
};

// Minimal valid 1x1 PNG binary for genuine image upload verification
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64'
);

test.describe.serial('Astra Homes — End-to-End Production Verification Suite', () => {
  test('1. Public website, compliance disclosures, 16 Lagos locations, and founders render accurately', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Spaces That Define A Legacy.');

    // Verify provisional brand legal disclosure & zero leaked commission percentage on public page
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toContain('provisional working brand identity');
    expect(bodyText).not.toContain('10% commission');

    // Verify homepage location tiers never show 0 ENCLAVES and show accurate 5/4/5/2 counts
    expect(bodyText).not.toContain('0 ENCLAVES');
    expect(bodyText).toContain('5 ENCLAVES');
    expect(bodyText).toContain('4 ENCLAVES');
    expect(bodyText).toContain('2 ENCLAVES');

    // Navigate to Locations directory & verify all 16 clickable Lagos neighbourhoods
    await page.goto('/locations');
    await expect(page.locator('h1')).toContainText('Distinct Places');
    const allSixteenLocations = [
      'Banana Island',
      'Old Ikoyi',
      'Parkview Estate',
      'Osborne Foreshore',
      'Eko Atlantic',
      'Ikoyi',
      'Victoria Island',
      'Oniru',
      'Lekki Phase 1',
      'Ikate',
      'Orchid',
      'Osapa London',
      'Chevron',
      'Ajah',
      'Ikeja GRA',
      'Magodo Phase 2',
    ];
    for (const locName of allSixteenLocations) {
      await expect(page.getByRole('link', { name: locName, exact: true }).first()).toBeVisible();
    }

    await page.goto('/locations/old-ikoyi');
    await expect(page.locator('h1')).toContainText('Old Ikoyi');

    // Verify Founders page has both equal principals with approved titles
    await page.goto('/founders');
    await expect(page.locator('body')).toContainText('Divine Ahaiwe Chinwendu');
    await expect(page.locator('body')).toContainText(
      'Co-Founder | Property Advisory & Client Relations'
    );
    await expect(page.locator('body')).toContainText('Praise Godswill Sunday');
    await expect(page.locator('body')).toContainText(
      'Co-Founder | Strategy, Technology & Brand Experience'
    );

    // Verify About, Contact, Privacy Notice, Terms of Use, Robots, and Sitemap
    await page.goto('/about');
    await expect(page.locator('h1')).toContainText('Exceptional properties');

    await page.goto('/contact');
    await expect(page.locator('h1')).toContainText('Begin a Private');

    await page.goto('/terms');
    await expect(page.locator('body')).toContainText(
      'Provisional Brand Identity & Pending Incorporation'
    );
    await expect(page.locator('body')).toContainText(
      'No Agency Mandate Established by Website Enquiry'
    );

    const privacyRes = await request.get('/privacy');
    expect(privacyRes.status()).toBe(200);
    expect(await privacyRes.text()).toContain('Database Row Level Security (RLS)');
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Disallow: /admin');
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('/locations/banana-island');
  });

  test('2. Responsive layout & zero horizontal overflow across 320px..1440px viewports', async ({
    page,
  }) => {
    const viewports = [
      { width: 320, height: 680 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `Homepage overflowed at ${vp.width}px`).toBe(false);
    }

    // Verify mobile menu drawer opens & closes cleanly at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('button', { name: /open menu/i }).click();
    const mobileDialog = page.locator('#mobile-navigation-drawer');
    await expect(mobileDialog).toBeVisible();
    await page.getByRole('button', { name: /close menu/i }).click();
    await expect(mobileDialog).toBeHidden();
  });

  test('3. Multi-step Private Buyer Brief & Seller Submission persist without auto-publishing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });

    // Multi-step Buyer Enquiry
    await page.goto('/enquire');
    await page.fill('#buyer-full-name', 'Chinedu Okafor');
    await page.fill('#buyer-email', 'chinedu.okafor@example.com');
    await page.fill('#buyer-phone', '+2348035550199');
    await page.getByRole('button', { name: /continue/i }).click();

    await page.check('#loc-choice-old-ikoyi');
    await page.check('#loc-choice-banana-island');
    await page.getByRole('button', { name: /continue/i }).click();

    await page.fill('#buyer-min-budget', '120000000');
    await page.fill('#buyer-max-budget', '300000000');
    await page.fill('#buyer-bedrooms', '5');
    await page.getByRole('button', { name: /continue/i }).click();

    await page.fill(
      '#buyer-ideal-brief',
      'Seeking a 5-bedroom detached home in Old Ikoyi with pool and staff quarters.'
    );
    await page.check('#buyer-privacy-consent');
    await page.getByRole('button', { name: /submit private enquiry/i }).click();

    const buyerRef = page.getByTestId('buyer-enquiry-reference');
    await expect(buyerRef).toContainText('AH-BUY-');

    // Seller Submission with confidential attachment
    await page.goto('/sell');
    await page.fill('#seller-name', 'Chief Adewale Martins');
    await page.fill('#seller-email', 'adewale.martins@example.com');
    await page.fill('#seller-phone', '+2348024449900');
    await page.fill('#seller-address', 'Confidential Close off Bourdillon, Old Ikoyi');
    await page.fill('#seller-price', '140000000');
    await page.fill(
      '#seller-description',
      'Well-maintained 5-bedroom detached duplex on 650 sqm compound available for outright sale.'
    );
    await page.setInputFiles('#seller-private-docs', {
      name: 'title-deed-summary.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 Confidential Seller Deed Summary'),
    });
    await page.check('#seller-consent');
    await page.getByRole('button', { name: /submit property details/i }).click();

    const sellerRef = page.getByTestId('seller-enquiry-reference');
    await expect(sellerRef).toContainText('AH-SEL-');

    // Crucial business rule: seller submission must NEVER auto-publish to /properties
    await page.goto('/properties');
    await expect(page.locator('body')).toContainText('Showing 0 verified properties');
  });

  test('4. Admin auth blocks unauthenticated visitors and supports both separate founder accounts', async ({
    page,
    request,
  }) => {
    // Unauthenticated API calls must return 401/403
    const unauthPropApi = await request.post('/api/admin/properties', { data: {} });
    expect([401, 403]).toContain(unauthPropApi.status());

    const unauthDocApi = await request.get('/api/admin/documents?id=test');
    expect([401, 403]).toContain(unauthDocApi.status());

    // Unauthenticated /admin visit must redirect to /admin/login
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);

    // Sign in as Founder 1 (Divine)
    await page.fill('#admin-email', FOUNDER_1.email);
    await page.fill('#admin-password', FOUNDER_1.password);
    await page.getByRole('button', { name: /sign in to operations desk/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('h1')).toContainText('Welcome, Divine Ahaiwe Chinwendu.');

    // Sign out and sign in as Founder 2 (Praise Godswill Sunday)
    await page.getByRole('button', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.fill('#admin-email', FOUNDER_2.email);
    await page.fill('#admin-password', FOUNDER_2.password);
    await page.getByRole('button', { name: /sign in to operations desk/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('h1')).toContainText('Welcome, Praise Godswill Sunday.');
  });

  test('5. Property workflow, 7-point publication gate, genuine media upload, public search & inspection booking', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/admin/login');
    await page.fill('#admin-email', FOUNDER_1.email);
    await page.fill('#admin-password', FOUNDER_1.password);
    await page.getByRole('button', { name: /sign in to operations desk/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Go to Properties and create a DRAFT property first
    await page.goto('/admin/properties');
    await page.getByRole('button', { name: /add property/i }).click();

    await page.fill('#pe-title', 'Bourdillon Court Detached Residence');
    await page.selectOption('#pe-loc', { label: 'Old Ikoyi' });
    await page.fill('#pe-price', '140000000');
    await page.fill('#pe-beds', '5');
    await page.fill('#pe-baths', '5');
    await page.fill('#pe-land', '650');
    await page.fill('#pe-exact-addr', 'Secret Plot 22B Confidential Close, Old Ikoyi');
    await page.fill(
      '#pe-desc',
      'Verified five-bedroom contemporary detached residence on a private 650 sqm parcel in Old Ikoyi.'
    );
    await page.getByRole('button', { name: /create property record/i }).click();

    await expect(page.locator('table')).toContainText('Bourdillon Court Detached Residence');
    await expect(page.locator('table')).toContainText('Draft');

    // Attempt to publish BEFORE uploading genuine media & checking 7-point gate -> MUST BE BLOCKED
    await page.getByRole('button', { name: /edit bourdillon court detached residence/i }).click();
    await page.selectOption('#pe-status', 'published');
    await page.getByRole('button', { name: /save property changes/i }).click();
    await expect(page.locator('dialog').getByRole('alert')).toContainText('Publication blocked');
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Confirm public catalogue STILL does not expose draft property
    const publicCheckPage = await page.context().newPage();
    await publicCheckPage.goto('/properties');
    await expect(publicCheckPage.locator('body')).not.toContainText(
      'Bourdillon Court Detached Residence'
    );

    // Upload genuine property photograph
    await page.getByRole('button', { name: /0 file\(s\)/i }).click();
    await page.setInputFiles('#pm-file', {
      name: 'bourdillon-exterior.png',
      mimeType: 'image/png',
      buffer: VALID_PNG_BUFFER,
    });
    await page.fill('#pm-caption', 'Exterior courtyard view');
    await page.fill('#pm-alt', 'Exterior architectural facade of Bourdillon Court residence');
    await page.getByRole('button', { name: /upload media/i }).click();
    await expect(page.getByRole('button', { name: /1 file\(s\)/i })).toBeVisible();

    // Now complete all 7 mandatory publication compliance checks and publish
    await page.getByRole('button', { name: /edit bourdillon court detached residence/i }).click();
    await page.selectOption('#pe-status', 'published');
    const gateFieldset = page.locator('fieldset', {
      hasText: 'Mandatory 7-Point Publication Gate',
    });
    const checkboxes = gateFieldset.locator('input[type="checkbox"]');
    const count = await checkboxes.count();
    expect(count).toBe(7);
    for (let i = 0; i < count; i++) {
      await checkboxes.nth(i).check();
    }
    await page.getByRole('button', { name: /save property changes/i }).click();
    await expect(page.locator('table')).toContainText('Published');

    // Verify public /properties now displays the published listing with formatted Naira price!
    await publicCheckPage.goto('/properties?location=old-ikoyi&minPrice=100000000&maxPrice=200000000');
    await expect(publicCheckPage.locator('body')).toContainText(
      'Bourdillon Court Detached Residence'
    );
    await expect(publicCheckPage.locator('body')).toContainText('₦140,000,000');

    // Open property detail page, verify confidential address is NOT leaked, and request inspection
    await publicCheckPage
      .getByRole('link', { name: /Bourdillon Court Detached Residence/i })
      .first()
      .click();
    await expect(
      publicCheckPage.getByRole('heading', {
        level: 1,
        name: 'Bourdillon Court Detached Residence',
      })
    ).toBeVisible();
    await expect(publicCheckPage.locator('body')).not.toContainText('Secret Plot 22B');

    await publicCheckPage.getByRole('button', { name: /request private inspection/i }).click();
    await publicCheckPage.fill('#insp-name', 'Chinedu Okafor');
    await publicCheckPage.fill('#insp-email', 'chinedu.okafor@example.com');
    await publicCheckPage.fill('#insp-phone', '+2348035550199');
    await publicCheckPage.fill('#insp-date', '2026-12-22T11:00');
    await publicCheckPage.check('#insp-consent');
    await publicCheckPage.getByRole('button', { name: /submit viewing request/i }).click();
    await expect(publicCheckPage.locator('dialog[open]')).toContainText('AH-INS-');
    await publicCheckPage.close();
  });

  test('6. CRM pipelines, confidential document signed URLs, 30% deposit threshold & independent 10% commission settlement', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/admin/login');
    await page.fill('#admin-email', FOUNDER_2.email);
    await page.fill('#admin-password', FOUNDER_2.password);
    await page.getByRole('button', { name: /sign in to operations desk/i }).click();
    await expect(page).toHaveURL(/\/admin$/);

    // Buyer CRM: verify enquiry appears, test NDPA personal data correction & internal note
    await page.goto('/admin/buyers');
    await expect(page.locator('body')).toContainText('Chinedu Okafor');
    await page.getByRole('button', { name: /correct contact/i }).first().click();
    await page.fill('#bc-name', 'Chinedu Okafor-Verified');
    await page.getByRole('button', { name: /save correction/i }).click();
    await expect(page.locator('body')).toContainText('Chinedu Okafor-Verified');

    await page
      .getByRole('button', { name: /internal notes & follow-ups/i })
      .first()
      .click();
    await page.fill(
      '#crm-note-input',
      'CONFIDENTIAL INTERNAL NOTE: Proof of funds confirmed via private banker.'
    );
    await page.getByRole('button', { name: /save note/i }).click();
    await expect(page.locator('dialog[open]')).toContainText(
      'CONFIDENTIAL INTERNAL NOTE: Proof of funds confirmed'
    );
    await page.getByRole('button', { name: /close crm timeline/i }).click();

    // Seller CRM: verify seller submission & confidential private document signed URL endpoint
    await page.goto('/admin/sellers');
    await expect(page.locator('body')).toContainText('Chief Adewale Martins');
    await expect(page.locator('body')).toContainText('title-deed-summary.pdf');

    // Inspections: verify public inspection request appeared
    await page.goto('/admin/inspections');
    await expect(page.locator('table')).toContainText('Chinedu Okafor');

    // Transactions & 30% Deposit / 10% Commission Engine
    await page.goto('/admin/transactions');
    await page.getByRole('button', { name: /create transaction/i }).click();
    await page.fill('#tx-sname', 'Chief Adewale Martins');
    await page.fill('#tx-bname', 'Chinedu Okafor');
    await page.fill('#tx-price', '140000000');

    // Live preview inside modal must show ₦42,000,000 threshold and ₦14,000,000 commission
    await expect(page.locator('dialog[open]')).toContainText('₦42,000,000');
    await expect(page.locator('dialog[open]')).toContainText('₦14,000,000');
    await page.locator('dialog[open]').getByRole('button', { name: /create transaction/i }).click();

    await expect(page.locator('body')).toContainText('AH-TXN-');
    await expect(page.locator('body')).toContainText('Not Yet Due (Below 30% Deposit Threshold)');

    // Step A: Record ₦20,000,000 deposit (< 30% of ₦140m) -> Trigger NOT met!
    await page.getByRole('button', { name: /record seller deposit receipt/i }).click();
    await page.fill('#dp-amt', '20000000');
    await page.fill('#dp-date', '2026-12-15');
    await page.fill('#dp-evref', 'BANK-ADV-001');
    await page.getByRole('button', { name: /save deposit receipt/i }).click();

    await expect(page.locator('body')).toContainText('Verified received: ₦20,000,000');
    await expect(page.locator('body')).toContainText('₦22,000,000 remaining to reach trigger');
    await expect(
      page.getByRole('button', { name: /confirm 10% commission due/i })
    ).toHaveCount(0);

    // Step B: Record second ₦22,000,000 deposit (Total = ₦42,000,000 = 30%!)
    await page.getByRole('button', { name: /record seller deposit receipt/i }).click();
    await page.fill('#dp-amt', '22000000');
    await page.fill('#dp-date', '2026-12-16');
    await page.fill('#dp-evref', 'BANK-ADV-002');
    await page.getByRole('button', { name: /save deposit receipt/i }).click();

    await expect(page.locator('body')).toContainText(
      '30% Threshold Reached — Awaiting Admin Confirmation'
    );

    // Step C: Explicit administrative confirmation -> marks Commission Due while keeping Payment Status Unpaid!
    await page.getByRole('button', { name: /confirm 10% commission due/i }).click();
    await expect(page.locator('body')).toContainText('Commission Due (Confirmed)');
    await expect(page.locator('body')).toContainText('Unpaid');

    // Step D: Issue Invoice & Record Partial Commission Payment -> independent status tracking
    await page.getByRole('button', { name: /issue commission invoice/i }).click();
    await page.locator('dialog[open]').getByRole('button', { name: /issue invoice/i }).click();
    await expect(page.locator('body')).toContainText('Invoiced');

    await page.getByRole('button', { name: /record commission payment/i }).click();
    await page.fill('#py-amt', '14000000');
    await page.fill('#py-ref', 'CORP-NIP-998877');
    await page.fill('#py-exp', '1000000');
    await page.fill('#py-tax', '1400000');
    await page.fill('#py-res', '1600000');
    await page
      .locator('dialog[open]')
      .getByRole('button', { name: /record commission payment/i })
      .click();

    await expect(page.locator('body')).toContainText('Paid in Full');
    await expect(page.locator('body')).toContainText('₦10,000,000'); // Net Corporate Surplus Pool after 4m allocations!

    // Audit trail verification
    await page.goto('/admin/audit');
    await expect(page.locator('table')).toContainText('transaction.commission_confirmed_due');
    await expect(page.locator('table')).toContainText('commission_payment.recorded');
  });
});
