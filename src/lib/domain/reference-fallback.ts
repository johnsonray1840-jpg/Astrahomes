import type {
  FounderProfile,
  LocationRecord,
  PropertyAmenity,
  SiteSettings,
} from '@/types/domain';

export const DEFAULT_LEGAL_STATUS_DISCLAIMER =
  'Astra Homes is a provisional working brand identity pending Corporate Affairs Commission (CAC) name availability search, reservation, and incorporation as a Nigerian Private Company Limited by Shares. It is not represented as a CAC-registered company, nor as holding LASRERA registration, licensing, or other regulatory accreditation until formal incorporation and applicable statutory registrations are completed.';

export const FALLBACK_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  brand_name: 'ASTRA HOMES',
  is_provisional_brand: true,
  legal_company_name: null,
  legal_status_disclaimer: DEFAULT_LEGAL_STATUS_DISCLAIMER,
  company_structure_note:
    'Intended Nigerian Private Company Limited by Shares (50% / 50% equal founder ownership between Divine Ahaiwe Chinwendu and Praise Godswill Sunday, subject to final incorporation documents and legal advice).',
  positioning_statement: 'Exceptional properties. Thoughtfully represented.',
  hero_eyebrow: 'LAGOS · PRIVATE PROPERTY BROKERAGE & ADVISORY',
  hero_headline: 'Spaces That Define A Legacy.',
  hero_supporting_text:
    'A considered collection of exceptional properties across Lagos, thoughtfully represented for those who value distinction, location and lasting value.',
  official_phone: null,
  official_email: null,
  whatsapp_number: null,
  office_location_label: 'Lagos, Nigeria',
  office_address: null,
  updated_at: '2026-12-15T00:00:00.000Z',
};

export const FALLBACK_FOUNDERS: FounderProfile[] = [
  {
    id: 'fallback-divine',
    slug: 'divine',
    full_name: 'Divine Ahaiwe Chinwendu',
    legal_name_note: 'Intended Shareholder & Director (subject to incorporation documents)',
    title: 'Co-Founder | Property Advisory & Client Relations',
    ownership_percentage: 50,
    biography:
      'Leads property sourcing, owner relationships, and private buyer advisory at Astra Homes. Focused on direct acquisition conversations with landlords, developers, and authorised property representatives, while guiding prospective buyers with discretion from initial brief through private inspection and sales negotiation.',
    responsibilities: [
      'Property sourcing and acquisition',
      'Direct prospecting',
      'Building relationships with landlords and property owners',
      'Building partnerships with developers and property representatives',
      "Identifying properties suitable for the company's portfolio",
      'Understanding client property requirements',
      'Buyer relationship management',
      'Property tours and inspection coordination',
      'Sales negotiations and follow-up',
      'Client acquisition and commercial relationships',
    ],
    portrait_url: '/images/founders/divine-ahaiwe-chinwendu.jpg',
    portrait_initials: 'DAC',
    display_order: 1,
    is_visible: true,
    created_at: '2026-12-15T00:00:00.000Z',
    updated_at: '2026-12-15T00:00:00.000Z',
  },
  {
    id: 'fallback-praise',
    slug: 'praise-godswill-sunday',
    full_name: 'Praise Godswill Sunday',
    legal_name_note: 'Intended Shareholder & Director (subject to incorporation documents)',
    title: 'Co-Founder | Strategy, Technology & Brand Experience',
    ownership_percentage: 50,
    biography:
      'Leads corporate strategy, brand positioning, digital product architecture, and operational systems at Astra Homes. Focused on designing the client experience, brokerage infrastructure, administration workflows, and reporting discipline that support transparent property representation.',
    responsibilities: [
      'Company strategy and business development',
      'Brand development and positioning',
      'Technology architecture',
      'Website development and management',
      'Digital marketing infrastructure',
      'Digital operations',
      'Administration systems',
      'Client experience and digital product design',
      'Business automation',
      'Operational processes and reporting',
      'Technology-led business expansion',
    ],
    portrait_url: '/images/founders/praise-godswill-sunday.jpg',
    portrait_initials: 'PGS',
    display_order: 2,
    is_visible: true,
    created_at: '2026-12-15T00:00:00.000Z',
    updated_at: '2026-12-15T00:00:00.000Z',
  },
];

export const FALLBACK_LOCATIONS: LocationRecord[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'banana-island',
    name: 'Banana Island',
    market_tier: 'ultra_premium',
    tier_label: 'Ultra-Premium Lagos',
    short_summary:
      'Gated waterfront peninsula defined by private residences, generous plots, and discreet residential living.',
    editorial_intro:
      "Banana Island stands among Lagos's most private residential enclaves—a planned waterfront community characterised by detached mansions, luxury apartments, and controlled estate access off Ikoyi.",
    lifestyle_positioning:
      'Suited to buyers seeking maximum privacy, waterfront proximity, statement detached residences, penthouses, or rare residential plots within a low-density gated environment.',
    relevant_categories: [
      'Luxury detached mansions',
      'Detached duplexes',
      'Penthouses',
      'Luxury apartments',
      'Premium estate plots',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a contemporary private luxury residence',
    editorial_image_register_id: 'ED-LOC-ULTRA',
    seo_title: 'Banana Island Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Explore verified residential homes, penthouses, and estate plots available for sale in Banana Island, Lagos through Astra Homes private representation.',
    display_order: 1,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    slug: 'old-ikoyi',
    name: 'Old Ikoyi',
    market_tier: 'ultra_premium',
    tier_label: 'Ultra-Premium Lagos',
    short_summary:
      'Tree-lined avenues, diplomatic heritage, expansive compounds, and contemporary vertical residences.',
    editorial_intro:
      "Old Ikoyi pairs mature residential avenues and established privacy with some of Lagos's most distinguished contemporary apartment towers, detached compounds, and land holdings.",
    lifestyle_positioning:
      'Appeals to principals, families, and institutional buyers who prioritise central island connectivity alongside quiet residential streets and generous plot proportions.',
    relevant_categories: [
      'Luxury detached mansions',
      'Luxury apartments',
      'Penthouses',
      'Residential land',
      'Commercial buildings',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt:
      'Editorial architectural photograph of a contemporary detached residence with landscaped courtyard',
    editorial_image_register_id: 'ED-HERO-01',
    seo_title: 'Old Ikoyi Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Discover represented luxury residences, penthouses, and land for sale in Old Ikoyi, Lagos with Astra Homes.',
    display_order: 2,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    slug: 'parkview-estate',
    name: 'Parkview Estate',
    market_tier: 'ultra_premium',
    tier_label: 'Ultra-Premium Lagos',
    short_summary:
      'Established residential estate in Ikoyi offering composed family residences and accessible island connections.',
    editorial_intro:
      'Parkview Estate offers an established residential setting within Ikoyi, known for detached family homes, contemporary townhouses, and private residential compounds.',
    lifestyle_positioning:
      'Well suited to families and private buyers looking for an Ikoyi residential address balancing serenity with direct access to Victoria Island and the Third Mainland corridor.',
    relevant_categories: [
      'Detached duplexes',
      'Luxury detached mansions',
      'Terraced houses',
      'Townhouses',
      'Residential land',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a refined modern residence exterior',
    editorial_image_register_id: 'ED-ARCH-DETAIL',
    seo_title: 'Parkview Estate Ikoyi Properties for Sale | Astra Homes',
    seo_description:
      'Browse verified houses, townhouses, and plots for sale in Parkview Estate, Ikoyi, thoughtfully represented by Astra Homes.',
    display_order: 3,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    slug: 'osborne-foreshore',
    name: 'Osborne Foreshore',
    market_tier: 'ultra_premium',
    tier_label: 'Ultra-Premium Lagos',
    short_summary:
      'Lagoon-facing gated phases in Ikoyi featuring organised residential streets and waterfront perspectives.',
    editorial_intro:
      'Osborne Foreshore combines gated residential phases along the Ikoyi shoreline with swift connections to the mainland and Victoria Island commercial districts.',
    lifestyle_positioning:
      'Attracts buyers seeking structured estate living, contemporary detached homes, and luxury apartments within the wider Ikoyi residential corridor.',
    relevant_categories: [
      'Detached duplexes',
      'Luxury apartments',
      'Penthouses',
      'Premium estate plots',
      'Townhouses',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial interior photograph of an open contemporary living space',
    editorial_image_register_id: 'ED-INT-02',
    seo_title: 'Osborne Foreshore Ikoyi Properties for Sale | Astra Homes',
    seo_description:
      'Explore verified properties for sale in Osborne Foreshore, Ikoyi, Lagos through Astra Homes private property advisory.',
    display_order: 4,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    slug: 'eko-atlantic',
    name: 'Eko Atlantic',
    market_tier: 'ultra_premium',
    tier_label: 'Ultra-Premium Lagos',
    short_summary:
      'Master-planned coastal district adjacent to Victoria Island designed for high-rise living and flagship commercial assets.',
    editorial_intro:
      'Eko Atlantic represents a modern coastal urban district adjoining Victoria Island, structured around high-specification residential towers, commercial plots, and corporate buildings.',
    lifestyle_positioning:
      'Positioned for buyers and corporate principals seeking elevated oceanfront apartments, penthouses, commercial land, or purpose-built commercial buildings.',
    relevant_categories: [
      'Luxury apartments',
      'Penthouses',
      'Commercial land',
      'Commercial buildings',
      'Office buildings',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a modern glass commercial tower',
    editorial_image_register_id: 'ED-COMM-05',
    seo_title: 'Eko Atlantic Properties for Sale | Astra Homes Lagos',
    seo_description:
      'View represented luxury apartments, commercial land, and buildings for sale in Eko Atlantic, Lagos.',
    display_order: 5,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    slug: 'ikoyi',
    name: 'Ikoyi',
    market_tier: 'prime_lagos',
    tier_label: 'Prime Lagos',
    short_summary:
      "Prestigious island district uniting residential calm, private clubs, and proximity to Lagos's commercial core.",
    editorial_intro:
      'Across its wider residential avenues and crescents, Ikoyi remains a benchmark address in Lagos for refined apartments, townhouses, detached residences, and select commercial offices.',
    lifestyle_positioning:
      'Chosen by buyers who value central island prestige, established streetscapes, and enduring residential and commercial desirability.',
    relevant_categories: [
      'Luxury apartments',
      'Penthouses',
      'Detached duplexes',
      'Townhouses',
      'Office buildings',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a contemporary luxury residence interior',
    editorial_image_register_id: 'ED-LOC-PRIME',
    seo_title: 'Ikoyi Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Explore verified residential and commercial properties for sale in Ikoyi, Lagos with Astra Homes.',
    display_order: 6,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    slug: 'victoria-island',
    name: 'Victoria Island',
    market_tier: 'prime_lagos',
    tier_label: 'Prime Lagos',
    short_summary:
      "Lagos's primary corporate, hospitality, and cosmopolitan residential district.",
    editorial_intro:
      'Victoria Island anchors corporate headquarters, dining, hospitality, and luxury vertical residences—making it focal for both executive residential acquisitions and investment-grade commercial buildings.',
    lifestyle_positioning:
      'Ideal for buyers seeking executive apartments, penthouses, office buildings, or commercial real estate at the centre of Lagos business life.',
    relevant_categories: [
      'Luxury apartments',
      'Penthouses',
      'Office buildings',
      'Commercial buildings',
      'Investment-grade commercial property',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of contemporary commercial architecture',
    editorial_image_register_id: 'ED-COMM-05',
    seo_title: 'Victoria Island Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Browse verified luxury apartments, penthouses, and commercial buildings for sale in Victoria Island, Lagos.',
    display_order: 7,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000108',
    slug: 'oniru',
    name: 'Oniru',
    market_tier: 'prime_lagos',
    tier_label: 'Prime Lagos',
    short_summary:
      'Private coastal enclave bridging Victoria Island and Lekki Phase 1 with contemporary residential developments.',
    editorial_intro:
      'Situated immediately east of Victoria Island, Oniru offers direct proximity to corporate districts alongside modern apartments, terraces, and detached homes.',
    lifestyle_positioning:
      'Suited to professionals and families seeking swift access to Victoria Island and Ikoyi within a dedicated residential neighbourhood.',
    relevant_categories: [
      'Luxury apartments',
      'Terraced houses',
      'Townhouses',
      'Detached duplexes',
      'Residential land',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of modern multi-level townhouse residences',
    editorial_image_register_id: 'ED-TOWN-04',
    seo_title: 'Oniru Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Discover verified apartments, townhouses, and residences for sale in Oniru, Lagos through Astra Homes.',
    display_order: 8,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000109',
    slug: 'lekki-phase-1',
    name: 'Lekki Phase 1',
    market_tier: 'prime_lagos',
    tier_label: 'Prime Lagos',
    short_summary:
      'Vibrant residential and commercial hub offering contemporary architecture and immediate island connectivity.',
    editorial_intro:
      'Lekki Phase 1 blends active lifestyle amenities with modern architectural detached duplexes, townhouses, apartments, and high-visibility commercial buildings.',
    lifestyle_positioning:
      'Appeals to buyers seeking modern architectural design, strong connectivity to Ikoyi via the Lekki-Ikoyi Link Bridge, or commercial premises in an active urban setting.',
    relevant_categories: [
      'Detached duplexes',
      'Terraced houses',
      'Luxury apartments',
      'Commercial buildings',
      'Residential land',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial photograph of a refined contemporary home interior',
    editorial_image_register_id: 'ED-LOC-PRIME',
    seo_title: 'Lekki Phase 1 Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Explore verified detached homes, apartments, land, and commercial buildings for sale in Lekki Phase 1, Lagos.',
    display_order: 9,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000110',
    slug: 'ikate',
    name: 'Ikate',
    market_tier: 'emerging_luxury',
    tier_label: 'Emerging Luxury Corridor',
    short_summary:
      'Well-connected residential pocket just beyond Lekki Phase 1 featuring contemporary gated estates and apartments.',
    editorial_intro:
      'Ikate sits along the primary Lekki corridor within close reach of Lekki Phase 1 and Victoria Island, hosting contemporary apartments, terraces, and detached residences.',
    lifestyle_positioning:
      'Well matched to buyers seeking modern residential layouts and convenient access to prime island employment and lifestyle centres.',
    relevant_categories: [
      'Detached duplexes',
      'Terraced houses',
      'Townhouses',
      'Luxury apartments',
      'Residential land',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a modern house with landscaped grounds',
    editorial_image_register_id: 'ED-LOC-EMERGING',
    seo_title: 'Ikate Lekki Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Find verified houses, terraces, and apartments for sale in Ikate, Lekki, Lagos with Astra Homes.',
    display_order: 10,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000111',
    slug: 'orchid',
    name: 'Orchid',
    market_tier: 'emerging_luxury',
    tier_label: 'Emerging Luxury Corridor',
    short_summary:
      'Expanding residential corridor known for gated micro-estates, modern duplexes, and family townhouses.',
    editorial_intro:
      'The Orchid corridor near Chevron Toll Plaza has developed around private residential courts featuring contemporary detached duplexes and terraced family homes.',
    lifestyle_positioning:
      'Suited to upper-middle and premium residential buyers seeking contemporary space within gated residential compounds.',
    relevant_categories: [
      'Detached duplexes',
      'Terraced houses',
      'Townhouses',
      'Premium estate plots',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a contemporary residence',
    editorial_image_register_id: 'ED-LOC-EMERGING',
    seo_title: 'Orchid Lekki Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Browse verified detached duplexes and terraced homes for sale along Orchid, Lekki, Lagos.',
    display_order: 11,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000112',
    slug: 'osapa-london',
    name: 'Osapa London',
    market_tier: 'emerging_luxury',
    tier_label: 'Emerging Luxury Corridor',
    short_summary:
      'Established Lekki residential district home to gated estates and contemporary detached residences.',
    editorial_intro:
      'Osapa London encompasses several established residential estates along the Lekki corridor, noted for spacious detached duplexes, mansions, and townhouses.',
    lifestyle_positioning:
      'Attracts families and private homeowners looking for contemporary architectural finishes within established Lekki estates.',
    relevant_categories: [
      'Detached duplexes',
      'Luxury detached mansions',
      'Terraced houses',
      'Townhouses',
      'Residential land',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of contemporary residential architecture',
    editorial_image_register_id: 'ED-TOWN-04',
    seo_title: 'Osapa London Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Explore verified detached duplexes, townhouses, and land for sale in Osapa London, Lekki, Lagos.',
    display_order: 12,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000113',
    slug: 'chevron',
    name: 'Chevron',
    market_tier: 'emerging_luxury',
    tier_label: 'Emerging Luxury Corridor',
    short_summary:
      'Organised residential estates anchored by tranquil streets and dependable family living.',
    editorial_intro:
      'The Chevron Drive axis and its surrounding gated estates offer structured residential communities favoured by families seeking security and calm.',
    lifestyle_positioning:
      'Ideal for buyers prioritising gated residential order, detached family homes, and estate plots along the Lekki corridor.',
    relevant_categories: [
      'Detached duplexes',
      'Terraced houses',
      'Townhouses',
      'Premium estate plots',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial photograph of a contemporary residence with garden',
    editorial_image_register_id: 'ED-LOC-EMERGING',
    seo_title: 'Chevron Lekki Properties for Sale | Astra Homes Lagos',
    seo_description:
      'View verified residential properties and estate plots for sale in Chevron, Lekki, Lagos with Astra Homes.',
    display_order: 13,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000114',
    slug: 'ajah',
    name: 'Ajah',
    market_tier: 'emerging_luxury',
    tier_label: 'Emerging Luxury Corridor',
    short_summary:
      'Gateway corridor to eastern Lekki offering emerging gated estates, residential plots, and family homes.',
    editorial_intro:
      'Ajah connects the central Lekki axis to expanding residential estates and land opportunities suited to upper-middle residential buyers and long-term owners.',
    lifestyle_positioning:
      'Positioned for buyers seeking accessible detached homes, terraces, and verified residential plots within structured estates.',
    relevant_categories: [
      'Detached duplexes',
      'Terraced houses',
      'Residential land',
      'Premium estate plots',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial photograph of open landscaped horizon representing residential land',
    editorial_image_register_id: 'ED-LAND-03',
    seo_title: 'Ajah Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Discover verified homes and residential land for sale in Ajah, Lagos, represented by Astra Homes.',
    display_order: 14,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000115',
    slug: 'ikeja-gra',
    name: 'Ikeja GRA',
    market_tier: 'premium_mainland',
    tier_label: 'Premium Mainland',
    short_summary:
      "The mainland's foremost low-density heritage address, prized for generous plots, privacy, and airport proximity.",
    editorial_intro:
      'Ikeja GRA stands as the premier residential enclave on the Lagos Mainland—characterised by broad avenues, substantial detached residences, gated courts, and proximity to the seat of state administration and international airport.',
    lifestyle_positioning:
      'Preferred by mainland principals, executives, and families who demand island-calibre architecture and privacy on the Lagos Mainland.',
    relevant_categories: [
      'Luxury detached mansions',
      'Detached duplexes',
      'Townhouses',
      'Residential land',
      'Commercial buildings',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt:
      'Editorial architectural photograph of a distinguished contemporary detached residence',
    editorial_image_register_id: 'ED-LOC-MAINLAND',
    seo_title: 'Ikeja GRA Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Explore verified luxury residences, townhouses, and land for sale in Ikeja GRA, Lagos Mainland with Astra Homes.',
    display_order: 15,
    is_active: true,
    published_property_count: 0,
  },
  {
    id: '00000000-0000-4000-8000-000000000116',
    slug: 'magodo-phase-2',
    name: 'Magodo Phase 2',
    market_tier: 'premium_mainland',
    tier_label: 'Premium Mainland',
    short_summary:
      'Controlled-access mainland residential estate known for family residences and orderly neighbourhood planning.',
    editorial_intro:
      "Magodo GRA Phase 2 (Shangisha) is one of the Lagos Mainland's best-known gated residential estates, offering detached family duplexes, contemporary rebuilds, and residential plots with swift expressway connectivity.",
    lifestyle_positioning:
      'Suited to families and mainland homeowners seeking an established gated estate environment with strong residential community character.',
    relevant_categories: [
      'Detached duplexes',
      'Luxury detached mansions',
      'Terraced houses',
      'Premium estate plots',
    ],
    editorial_image_url:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85',
    editorial_image_alt: 'Editorial architectural photograph of a modern detached family home',
    editorial_image_register_id: 'ED-LOC-MAINLAND',
    seo_title: 'Magodo Phase 2 Properties for Sale | Astra Homes Lagos',
    seo_description:
      'Browse verified detached houses and residential plots for sale in Magodo Phase 2, Lagos with Astra Homes.',
    display_order: 16,
    is_active: true,
    published_property_count: 0,
  },
];

export const FALLBACK_AMENITIES: PropertyAmenity[] = [
  { id: 'am-1', slug: 'private-swimming-pool', name: 'Private Swimming Pool', category_group: 'lifestyle' },
  { id: 'am-2', slug: 'private-cinema', name: 'Private Cinema Room', category_group: 'lifestyle' },
  { id: 'am-3', slug: 'rooftop-terrace', name: 'Rooftop Lounge & Terrace', category_group: 'lifestyle' },
  { id: 'am-4', slug: 'waterfront-access', name: 'Waterfront / Jetty Access', category_group: 'exterior' },
  { id: 'am-5', slug: 'private-elevator', name: 'Private Passenger Elevator', category_group: 'architecture' },
  { id: 'am-6', slug: 'smart-home-automation', name: 'Smart Home Automation', category_group: 'technology' },
  { id: 'am-7', slug: 'fitted-wet-dry-kitchen', name: 'Fitted Wet & Dry Kitchens', category_group: 'interior' },
  { id: 'am-8', slug: 'boys-quarters', name: 'Staff Quarters (BQ)', category_group: 'utility' },
  { id: 'am-9', slug: 'gated-estate-security', name: '24-Hour Gated Estate Security', category_group: 'security' },
  { id: 'am-10', slug: 'dedicated-power-backup', name: 'Dedicated Power & Inverter System', category_group: 'utility' },
  { id: 'am-11', slug: 'water-treatment-plant', name: 'Water Treatment System', category_group: 'utility' },
  { id: 'am-12', slug: 'gym-wellness-suite', name: 'Private Gym / Wellness Suite', category_group: 'lifestyle' },
  { id: 'am-13', slug: 'double-height-living', name: 'Double-Height Principal Living Room', category_group: 'architecture' },
  { id: 'am-14', slug: 'ample-secure-parking', name: 'Multi-Car Private Compound Parking', category_group: 'exterior' },
  { id: 'am-15', slug: 'central-air-conditioning', name: 'Concealed / Central Air Conditioning', category_group: 'technology' },
  { id: 'am-16', slug: 'dedicated-office-study', name: 'Private Study / Home Office', category_group: 'interior' },
];
