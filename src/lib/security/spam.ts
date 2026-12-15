export interface SpamCheckResult {
  passed: boolean;
  reason?: string;
}

/**
 * Verifies accessible honeypot field and optional Cloudflare Turnstile token when configured.
 * Never fabricates Turnstile verification when TURNSTILE_SECRET_KEY is unset.
 */
export async function verifyPublicFormSpamProtection(params: {
  honeypot?: string;
  turnstileToken?: string;
  remoteIp?: string | null;
}): Promise<SpamCheckResult> {
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { passed: false, reason: 'Automated submission rejected.' };
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!turnstileSecret) {
    return { passed: true };
  }

  if (!params.turnstileToken) {
    return { passed: false, reason: 'Security verification token is required.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.set('secret', turnstileSecret);
    formData.set('response', params.turnstileToken);
    if (params.remoteIp) {
      formData.set('remoteip', params.remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      return { passed: false, reason: 'Unable to validate security challenge.' };
    }
    const payload = (await res.json()) as { success?: boolean };
    if (!payload.success) {
      return { passed: false, reason: 'Security challenge verification failed.' };
    }
    return { passed: true };
  } catch {
    return { passed: false, reason: 'Security challenge service unavailable.' };
  }
}
