import { createClient } from 'npm:@supabase/supabase-js@2'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'
import {
  logSendFailure,
  logSendResult,
  serviceClient,
} from '../_shared/transactional-email-templates/log-email-send.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

const TEMPLATE = 'event-registration-confirmed'
const SITE_URL = Deno.env.get('SITE_URL') || 'https://vulpyacademy.com'

function json(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function formatDatePtBr(iso: string): string {
  try {
    const d = new Date(iso)
    const date = d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    })
    const time = d.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    })
    return `${date} às ${time}`
  } catch {
    return iso
  }
}

function modalityLabel(m: string | null): string {
  if (m === 'presencial') return 'Presencial'
  if (m === 'online') return 'Online'
  if (m === 'hibrido') return 'Híbrido'
  return m ?? ''
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  // Identify the caller — the recipient is always the authenticated user.
  const authHeader = req.headers.get('Authorization') ?? ''
  const anonClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: userData, error: userError } = await anonClient.auth.getUser()
  const user = userData?.user
  if (userError || !user?.email) {
    return json({ error: 'Unauthorized' }, 401)
  }

  let eventId: string
  try {
    const body = await req.json()
    eventId = String(body?.eventId ?? '')
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  if (!/^[0-9a-f-]{36}$/i.test(eventId)) {
    return json({ error: 'eventId must be a valid id' }, 400)
  }

  const supabase = serviceClient()

  // The registration must exist — this is what the email confirms.
  const { data: registration, error: regError } = await supabase
    .from('event_registrations')
    .select('id')
    .eq('event_id', eventId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (regError) {
    console.error('Failed to load registration', regError)
    return json({ error: 'Failed to load registration' }, 500)
  }
  if (!registration) {
    return json({ error: 'Registration not found' }, 404)
  }

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, title, event_date, location, modality')
    .eq('id', eventId)
    .maybeSingle()

  if (eventError || !event) {
    return json({ error: 'Event not found' }, 404)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle()

  try {
    const result = await sendTemplateEmail(TEMPLATE, user.email, {
      idempotencyKey: `registration-confirm-${event.id}-${user.id}`,
      templateData: {
        userName: profile?.full_name ?? user.user_metadata?.full_name ?? null,
        eventTitle: event.title,
        eventDate: formatDatePtBr(event.event_date),
        eventLocation: event.location,
        eventModality: modalityLabel(event.modality),
        eventUrl: `${SITE_URL}/evento/${event.id}`,
      },
    })
    await logSendResult(supabase, TEMPLATE, user.email, result)
    return json({ success: result.sent, reason: result.sent ? null : result.reason })
  } catch (error) {
    await logSendFailure(supabase, TEMPLATE, user.email, error)
    console.error('Failed to send registration email', error)
    return json({ error: 'Failed to send email' }, 500)
  }
})
