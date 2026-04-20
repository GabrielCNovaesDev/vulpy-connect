import { createClient } from 'npm:@supabase/supabase-js@2'

// Runs every 15 minutes via pg_cron. Finds events starting in the next ~24h
// and enqueues a reminder email for each inscribed user that hasn't been
// reminded yet and hasn't checked in.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const SITE_URL = 'https://vulpy-connect.lovable.app'

function formatDatePtBr(iso: string): string {
  try {
    const d = new Date(iso)
    const date = d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    const time = d.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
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
  return ''
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // Window: events starting between now+23h and now+25h
  const now = new Date()
  const windowStart = new Date(now.getTime() + 23 * 60 * 60 * 1000).toISOString()
  const windowEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000).toISOString()

  const { data: events, error: eventsErr } = await supabase
    .from('events')
    .select('id, title, event_date, location, modality, transmission_link')
    .gte('event_date', windowStart)
    .lte('event_date', windowEnd)
    .in('status', ['published', 'ongoing'])

  if (eventsErr) {
    console.error('Failed to query events', eventsErr)
    return new Response(JSON.stringify({ error: eventsErr.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let totalEnqueued = 0
  let totalSkipped = 0

  for (const ev of events ?? []) {
    const { data: regs, error: regsErr } = await supabase
      .from('event_registrations')
      .select('id, user_id, checked_in, reminder_sent_at')
      .eq('event_id', ev.id)
      .is('reminder_sent_at', null)
      .or('checked_in.is.null,checked_in.eq.false')

    if (regsErr) {
      console.error('Failed to load registrations', { event: ev.id, regsErr })
      continue
    }

    if (!regs || regs.length === 0) continue

    const userIds = regs.map((r) => r.user_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', userIds)

    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]))

    for (const reg of regs) {
      const profile = profileMap.get(reg.user_id)
      if (!profile?.email) {
        totalSkipped++
        continue
      }

      try {
        const { error: invokeErr } = await supabase.functions.invoke(
          'send-transactional-email',
          {
            body: {
              templateName: 'event-reminder-24h',
              recipientEmail: profile.email,
              idempotencyKey: `reminder-${ev.id}-${reg.user_id}`,
              templateData: {
                userName: profile.full_name,
                eventTitle: ev.title,
                eventDate: formatDatePtBr(ev.event_date),
                eventLocation: ev.location,
                eventModality: modalityLabel(ev.modality),
                eventUrl: `${SITE_URL}/evento/${ev.id}`,
                transmissionLink: ev.transmission_link,
              },
            },
          },
        )

        if (invokeErr) {
          console.error('Send invoke failed', {
            event: ev.id,
            user: reg.user_id,
            invokeErr,
          })
          continue
        }

        await supabase
          .from('event_registrations')
          .update({ reminder_sent_at: new Date().toISOString() })
          .eq('id', reg.id)

        totalEnqueued++
      } catch (e) {
        console.error('Unexpected error sending reminder', e)
      }
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      events_processed: events?.length ?? 0,
      enqueued: totalEnqueued,
      skipped: totalSkipped,
    }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    },
  )
})
