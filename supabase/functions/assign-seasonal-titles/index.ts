import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // DAY: yesterday's window
  const dayStart = new Date(today); dayStart.setUTCDate(dayStart.getUTCDate() - 1);
  const dayEnd = new Date(dayStart);

  // WEEK: last 7 days (rolling)
  const weekStart = new Date(today); weekStart.setUTCDate(weekStart.getUTCDate() - 7);
  const weekEnd = new Date(today); weekEnd.setUTCDate(weekEnd.getUTCDate() - 1);

  // MONTH: last 30 days
  const monthStart = new Date(today); monthStart.setUTCDate(monthStart.getUTCDate() - 30);
  const monthEnd = new Date(today); monthEnd.setUTCDate(monthEnd.getUTCDate() - 1);

  // YEAR: last 365 days
  const yearStart = new Date(today); yearStart.setUTCDate(yearStart.getUTCDate() - 365);
  const yearEnd = new Date(today); yearEnd.setUTCDate(yearEnd.getUTCDate() - 1);

  const tasks = [
    { key: "top_day", start: fmt(dayStart), end: fmt(dayEnd) },
    { key: "top_week", start: fmt(weekStart), end: fmt(weekEnd) },
    { key: "top_month", start: fmt(monthStart), end: fmt(monthEnd) },
    { key: "top_year", start: fmt(yearStart), end: fmt(yearEnd) },
  ];

  const results: Record<string, unknown> = {};
  for (const t of tasks) {
    const { error } = await supabase.rpc("compute_top_viewer", {
      p_title_key: t.key,
      p_start: t.start,
      p_end: t.end,
    });
    results[t.key] = error ? { error: error.message } : { ok: true, ...t };
  }

  return new Response(JSON.stringify({ results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
