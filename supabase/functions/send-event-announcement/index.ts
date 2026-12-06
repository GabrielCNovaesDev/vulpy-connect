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

const TEMPLATE = 'new-event-announcement'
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

  const authHeader = req.headers.get('Authorization') ?? ''
  const anonClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: userData, error: userError } = await anonClient.auth.getUser()
  const caller = userData?.user
  if (userError || !caller) {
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
    .select(
      'id, title, description, event_date, location, modality, status, visibility, study_group_id'
    )
    .eq('id', eventId)
    .maybeSingle()

  if (eventError || !event) {
    return json({ error: 'Event not found' }, 404)
  }
  if (event.status !== 'published') {
    return json({ error: 'Event is not published' }, 400)
  }

  // Only someone who manages the group may trigger the announcement.
  const { data: canManage } = await supabase.rpc('can_manage_group', {
    _group_id: event.study_group_id,
    _user_id: caller.id,
  })
  if (!canManage) {
    return json({ error: 'Forbidden' }, 403)
  }

  const { data: group } = await supabase
    .from('study_groups')
    .select('name')
    .eq('id', event.study_group_id)
    .maybeSingle()

  const { data: members } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', event.study_group_id)

  const memberIds = new Set((members ?? []).map((m: any) => m.user_id))

  const recipientIds = new Set<string>(memberIds)

  // Followers only receive announcements for public events, and only when they
  // have opted in to receive email from the platform (LGPD).
  if (event.visibility === 'public') {
    const { data: followers } = await supabase
      .from('group_followers')
      .select('user_id')
      .eq('group_id', event.study_group_id)

    for (const f of followers ?? []) {
      if (!memberIds.has((f as any).user_id)) recipientIds.add((f as any).user_id)
    }
  }

  if (recipientIds.size === 0) {
    return json({ success: true, sent: 0, skipped: 0 })
  }

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email, full_name, newsletter_enabled')
    .in('id', Array.from(recipientIds))

  const shared = {
    groupName: group?.name ?? null,
    eventTitle: event.title,
    eventDescription: (event.description ?? '').slice(0, 240) || null,
    eventDate: formatDatePtBr(event.event_date),
    eventLocation: event.location,
    eventModality: modalityLabel(event.modality),
    eventUrl: `${SITE_URL}/evento/${event.id}`,
    isInternal: event.visibility === 'internal',
  }

  let sent = 0
  let skipped = 0

  for (const profile of profiles ?? []) {
    const p = profile as any
    const isMember = memberIds.has(p.id)

    // Followers must have opted in; members are notified about their own group.
    if (!isMember && p.newsletter_enabled === false) {
      skipped++
      continue
    }
    if (!p.email) {
      skipped++
      continue
    }

    try {
      const result = await sendTemplateEmail(TEMPLATE, p.email, {
        idempotencyKey: `event-announcement-${event.id}-${p.id}`,
        templateData: {
          ...shared,
          userName: p.full_name ?? null,
          isMember,
        },
      })
      await logSendResult(supabase, TEMPLATE, p.email, result)
      if (result.sent) sent++
      else skipped++
    } catch (error) {
      await logSendFailure(supabase, TEMPLATE, p.email, error)
      console.error('Failed to send event announcement', error)
      skipped++
    }
  }

  return json({ success: true, sent, skipped })
})
