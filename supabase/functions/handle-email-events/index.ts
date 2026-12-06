// Resend webhook receiver (https://resend.com/docs/dashboard/webhooks).
// Records permanent bounces and spam complaints in public.suppressed_emails so
// send-email.ts stops sending to those addresses.
// Configure in Resend: endpoint <SUPABASE_URL>/functions/v1/handle-email-events,
// events email.bounced + email.complained, and set RESEND_WEBHOOK_SECRET.
import { Webhook } from 'npm:svix@1.42.0'
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

type SuppressionReason = 'bounce' | 'complaint'
type LogStatus = 'bounced' | 'complained'

function reasonMessage(reason: SuppressionReason): string {
  return reason === 'bounce'
    ? 'Permanent bounce — email address is invalid or rejected'
    : 'Spam complaint — recipient marked email as spam'
}

async function record(event: any, reason: SuppressionReason, status: LogStatus) {
  const recipients: string[] = Array.isArray(event?.data?.to)
    ? event.data.to
    : [event?.data?.to].filter(Boolean)

  for (const recipient of recipients) {
    const email = String(recipient).toLowerCase()

    const { error: suppressError } = await supabase
      .from('suppressed_emails')
      .upsert({ email, reason, metadata: null }, { onConflict: 'email' })
    if (suppressError) {
      console.error('Failed to upsert suppressed email', suppressError.message)
      throw new Error('Failed to record suppression')
    }

    const { error: logError } = await supabase.from('email_send_log').insert({
      message_id: event?.data?.email_id ?? null,
      template_name: 'system',
      recipient_email: email,
      status,
      error_message: reasonMessage(reason),
      metadata: null,
    })
    if (logError) {
      console.error('Failed to insert email_send_log', logError.message)
      throw new Error('Failed to record email event')
    }
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const secret = Deno.env.get('RESEND_WEBHOOK_SECRET')
  if (!secret) {
    console.error('RESEND_WEBHOOK_SECRET is not configured')
    return new Response('Not configured', { status: 500 })
  }

  const payload = await req.text()
  let event: any
  try {
    event = new Webhook(secret).verify(payload, {
      'svix-id': req.headers.get('svix-id') ?? '',
      'svix-timestamp': req.headers.get('svix-timestamp') ?? '',
      'svix-signature': req.headers.get('svix-signature') ?? '',
    })
  } catch {
    return new Response('Invalid signature', { status: 401 })
  }

  try {
    if (event.type === 'email.bounced') {
      // Only permanent bounces should suppress; transient ones may succeed later.
      const bounceType = event?.data?.bounce?.type
      if (!bounceType || bounceType === 'Permanent') {
        await record(event, 'bounce', 'bounced')
      }
    } else if (event.type === 'email.complained') {
      await record(event, 'complaint', 'complained')
    }
  } catch (e) {
    return new Response(String(e), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
