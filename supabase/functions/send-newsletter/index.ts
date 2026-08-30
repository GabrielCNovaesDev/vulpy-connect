// Weekly newsletter dispatcher
// Triggered by pg_cron every Monday at 8am.
// For each user with newsletter_enabled and matching upcoming events,
// sends the 'weekly-newsletter' template through Lovable's managed email API.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'
import { logSendFailure, logSendResult } from '../_shared/transactional-email-templates/log-email-send.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface EventRow {
  id: string
  title: string
  area: string
  event_date: string
  study_groups: { name: string } | null
}

function currentWeekKey(): string {
  // ISO week format: YYYY-Www
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })

  const week = currentWeekKey()
  const now = new Date()
  const horizon = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)

  // Fetch eligible recipients
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, full_name, email, newsletter_areas')
    .eq('newsletter_enabled', true)
    .eq('user_type', 'student')

  if (profilesError) {
    console.error('Failed to load profiles', profilesError)
    return new Response(
      JSON.stringify({ error: profilesError.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }

  const eligible = (profiles ?? []).filter(
    (p) => Array.isArray(p.newsletter_areas) && p.newsletter_areas.length > 0,
  )

  // Filter out users already sent this week
  const { data: alreadySent } = await supabase
    .from('newsletter_logs')
    .select('user_id')
    .eq('sent_week', week)

  const sentSet = new Set((alreadySent ?? []).map((r: any) => r.user_id))
  const recipients = eligible.filter((p) => !sentSet.has(p.id))

  let sent = 0
  let skipped = 0
  const errors: { user_id: string; error: string }[] = []

  for (const profile of recipients) {
    try {
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, title, area, event_date, study_groups(name)')
        .eq('status', 'published')
        .in('area', profile.newsletter_areas as string[])
        .gte('event_date', now.toISOString())
        .lte('event_date', horizon.toISOString())
        .order('event_date', { ascending: true })
        .limit(5)

      if (eventsError) {
        errors.push({ user_id: profile.id, error: eventsError.message })
        continue
      }

      const eventList = (events ?? []) as unknown as EventRow[]
      if (eventList.length === 0) {
        skipped++
        continue
      }

      const templateEvents = eventList.map((e) => ({
        id: e.id,
        title: e.title,
        area: e.area,
        event_date: e.event_date,
        group_name: e.study_groups?.name ?? 'Grupo de Estudos',
      }))

      try {
        const result = await sendTemplateEmail('weekly-newsletter', profile.email, {
          idempotencyKey: `newsletter-${profile.id}-${week}`,
          templateData: {
            name: profile.full_name?.split(' ')[0] ?? null,
            events: templateEvents,
          },
        })
        await logSendResult(supabase as any, 'weekly-newsletter', profile.email, result)
      } catch (sendError) {
        await logSendFailure(supabase as any, 'weekly-newsletter', profile.email, sendError)
        errors.push({
          user_id: profile.id,
          error: sendError instanceof Error ? sendError.message : String(sendError),
        })
        continue
      }

      await supabase.from('newsletter_logs').insert({
        user_id: profile.id,
        sent_week: week,
        events_count: templateEvents.length,
      })

      sent++
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      errors.push({ user_id: profile.id, error: message })
    }
  }

  return new Response(
    JSON.stringify({
      week,
      eligible: eligible.length,
      already_sent: sentSet.size,
      sent,
      skipped_no_events: skipped,
      errors,
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
