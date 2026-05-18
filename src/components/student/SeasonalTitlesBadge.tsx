import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Crown } from 'lucide-react';

const LABELS: Record<string, string> = {
  top_day: 'Top Espectador do Dia',
  top_week: 'Top Espectador da Semana',
  top_month: 'Top Espectador do Mês',
  top_year: 'Top Espectador do Ano',
};

interface Title {
  title_key: string;
  period_end: string;
  checkins_count: number;
}

/**
 * Shows the user's current seasonal titles. Each title is only displayed if the user
 * is still the current holder of that title (latest period for that title_key).
 */
export function SeasonalTitlesBadge({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const [titles, setTitles] = useState<Title[]>([]);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      // Latest row per title_key
      const { data } = await (supabase as any)
        .from('seasonal_titles')
        .select('title_key, period_end, checkins_count, user_id')
        .order('period_end', { ascending: false });
      if (!data) return;
      const latestPerKey = new Map<string, any>();
      for (const row of data) {
        if (!latestPerKey.has(row.title_key)) latestPerKey.set(row.title_key, row);
      }
      const mine = Array.from(latestPerKey.values()).filter((r) => r.user_id === userId);
      setTitles(mine as Title[]);
    })();
  }, [userId]);

  if (titles.length === 0) return null;

  return (
    <div className={compact ? 'flex flex-wrap gap-1.5' : 'flex flex-wrap gap-2'}>
      {titles.map((t) => (
        <Badge
          key={t.title_key}
          className="bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 border-0 hover:from-amber-400 hover:to-yellow-500"
          title={`${t.checkins_count} check-ins no período`}
        >
          <Crown className="h-3 w-3 mr-1" />
          {LABELS[t.title_key] || t.title_key}
        </Badge>
      ))}
    </div>
  );
}
