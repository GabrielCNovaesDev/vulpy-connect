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

const TEMPLATE = 'certificate-ready'
const SITE_URL = Deno.env.get('SITE_URL') || 'https://vulpyacademy.com'

function json(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const anonClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: userData, error: userError } = await anonClient.auth.getUser()
  const user = userData?.user
  if (userError || !user) {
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

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, title, workload_hours, study_group_id')
    .eq('id', eventId)
    .maybeSingle()

  if (eventError || !event) {
    return json({ error: 'Event not found' }, 404)
  }

  // Only someone who manages the event's group may trigger these emails.
  const { data: canManage, error: permError } = await supabase.rpc(
    'can_manage_group',
    { _group_id: event.study_group_id, _user_id: user.id }
  )

  if (permError) {
    console.error('Permission check failed', permError)
    return json({ error: 'Permission check failed' }, 500)
  }
  if (!canManage) {
    return json({ error: 'Forbidden' }, 403)
  }

  const { data: certificates, error: certError } = await supabase
    .from('certificates')
    .select('id, user_id')
    .eq('event_id', eventId)

  if (certError) {
    console.error('Failed to load certificates', certError)
    return json({ error: 'Failed to load certificates' }, 500)
  }

  const userIds = (certificates ?? []).map((c) => c.user_id)
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .in('id', userIds.length > 0 ? userIds : ['00000000-0000-0000-0000-000000000000'])

  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, p as { id: string; full_name: string | null; email: string | null }])
  )

  let sent = 0
  let skipped = 0
  let failed = 0

  for (const cert of certificates ?? []) {
    const profile = profileMap.get(cert.user_id)
    if (!profile?.email) {
      skipped++
      continue
    }

    try {
      const result = await sendTemplateEmail(TEMPLATE, profile.email, {
        idempotencyKey: `cert-ready-${cert.id}`,
        templateData: {
          userName: profile.full_name,
          eventTitle: event.title,
          workloadHours: event.workload_hours,
          certificateUrl: `${SITE_URL}/certificado/${cert.id}`,
        },
      })
      await logSendResult(supabase, TEMPLATE, profile.email, result)
      if (result.sent) sent++
      else skipped++
    } catch (error) {
      failed++
      await logSendFailure(supabase, TEMPLATE, profile.email, error)
      console.error('Failed to send certificate email', {
        certificate_id: cert.id,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  return json({ success: true, sent, skipped, failed })
})
