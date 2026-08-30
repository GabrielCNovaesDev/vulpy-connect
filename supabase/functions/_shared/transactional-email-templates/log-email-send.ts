import { createClient } from 'npm:@supabase/supabase-js@2'
import type { SendTemplateEmailResult } from './send-email.ts'

// Append-only history of app email sends. Notification/history only —
// never used to gate a send (Lovable enforces suppression at send time).

type SendLogStatus =
  | 'pending'
  | 'sent'
  | 'suppressed'
  | 'failed'
  | 'bounced'
  | 'complained'
  | 'dlq'

export function serviceClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )
}

export async function logEmailSend(
  supabase: ReturnType<typeof serviceClient>,
  entry: {
    templateName: string
    recipientEmail: string
    status: SendLogStatus
    errorMessage?: string
  }
): Promise<void> {
  const { error } = await supabase.from('email_send_log').insert({
    message_id: null,
    template_name: entry.templateName,
    recipient_email: entry.recipientEmail,
    status: entry.status,
    error_message: entry.errorMessage ?? null,
  })

  if (error) {
    console.error('Failed to write email_send_log', {
      code: error.code,
      message: error.message,
    })
  }
}

/** Logs the outcome of a sendTemplateEmail call. */
export async function logSendResult(
  supabase: ReturnType<typeof serviceClient>,
  templateName: string,
  recipientEmail: string,
  result: SendTemplateEmailResult
): Promise<void> {
  await logEmailSend(supabase, {
    templateName,
    recipientEmail,
    status: result.sent ? 'sent' : 'suppressed',
  })
}

/** Logs a thrown send failure. */
export async function logSendFailure(
  supabase: ReturnType<typeof serviceClient>,
  templateName: string,
  recipientEmail: string,
  error: unknown
): Promise<void> {
  const message = error instanceof Error ? error.message : String(error)
  await logEmailSend(supabase, {
    templateName,
    recipientEmail,
    status: 'failed',
    errorMessage: message.slice(0, 1000),
  })
}
