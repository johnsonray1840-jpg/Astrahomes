export interface DispatchNotificationInput {
  eventType:
    | 'new_buyer_enquiry'
    | 'new_seller_submission'
    | 'new_inspection_request'
    | 'inspection_reminder'
    | 'property_approval_required'
    | 'commission_payment_due'
    | 'transaction_status_update'
    | 'consultation_request';
  title: string;
  body: string;
  recipients: string[];
  relatedEntityType?: string;
  relatedEntityId?: string;
}

export interface NotificationDispatchOutcome {
  deliveryStatus: 'recorded' | 'sent' | 'skipped_provider_unconfigured' | 'failed';
  providerMessageId: string | null;
  deliveryChannel: 'in_app' | 'email_resend';
  warning?: string;
}

/**
 * Dispatches transactional email notifications via Resend when RESEND_API_KEY and recipients
 * are configured. Never fabricates delivery when credentials are unset (Section 18).
 */
export async function dispatchOutboundNotification(
  input: DispatchNotificationInput
): Promise<NotificationDispatchOutcome> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  const validRecipients = input.recipients.filter((r) => r.includes('@'));

  if (!resendKey || !fromEmail || validRecipients.length === 0) {
    return {
      deliveryStatus: 'skipped_provider_unconfigured',
      providerMessageId: null,
      deliveryChannel: 'in_app',
      warning:
        'Transactional email provider (RESEND_API_KEY / RESEND_FROM_EMAIL) or notification recipient emails are not yet configured. Notification recorded in dashboard inbox.',
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: validRecipients,
        subject: `[Astra Homes] ${input.title}`,
        text: `${input.title}\n\n${input.body}\n\nEvent: ${input.eventType}`,
      }),
    });

    if (!response.ok) {
      return {
        deliveryStatus: 'failed',
        providerMessageId: null,
        deliveryChannel: 'email_resend',
        warning: `Resend API responded with HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as { id?: string };
    return {
      deliveryStatus: 'sent',
      providerMessageId: data.id ?? null,
      deliveryChannel: 'email_resend',
    };
  } catch {
    return {
      deliveryStatus: 'failed',
      providerMessageId: null,
      deliveryChannel: 'email_resend',
      warning: 'Network error while dispatching email notification.',
    };
  }
}
