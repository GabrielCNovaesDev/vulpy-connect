import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { LeaderboardTable, type LeaderboardEntry } from '@/components/gamification/LeaderboardTable';
import { calculateLevel } from '@/lib/gamification';
import { COURSES } from '@/lib/constants';
import { Trophy, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

type Period = 'all' | 'monthly' | 'semester';

const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function getPeriodStart(period: Period): Date | null {
  const now = new Date();
  if (period === 'monthly') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (period === 'semester') {
    const semesterStartMonth = now.getMonth() < 6 ? 0 : 6;
    return new Date(now.getFullYear(), semesterStartMonth, 1);
  }
  return null;
}

function getPeriodLabel(period: Period): string {
  const now = new Date();
  if (period === 'monthly') {
    return `Ranking de ${MONTHS_PT[now.getMonth()]} ${now.getFullYear()}`;
  }
  if (period === 'semester') {
    const sem = now.getMonth() < 6 ? '1º' : '2º';
    return `Ranking ${sem} Semestre ${now.getFullYear()}`;
  }
  return 'Ranking Geral (todos os tempos)';
}

export default function Ranking() {
  const { user, profile } = useAuth();
  const [global, setGlobal] = useState<LeaderboardEntry[]>([]);
  const [tab, setTab] = useState('global');
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('all');
  const [courseFilter, setCourseFilter] = useState<string | null>(profile?.main_course || null);

  useEffect(() => {
    setCourseFilter(profile?.main_course || null);
  }, [profile?.main_course]);

  useEffect(() => {
    fetchRanking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const fetchRanking = async () => {
    setLoading(true);

    if (period === 'all') {
      const { data: xpRows } = await supabase
        .from('user_xp')
        .select('user_id, total_xp, level, current_streak' as any)
        .order('total_xp', { ascending: false })
        .limit(100);

      if (!xpRows || xpRows.length === 0) {
        setGlobal([]);
        setLoading(false);
        return;
      }

      const ids = (xpRows as any[]).map((r) => r.user_id);
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, main_course')
        .in('id', ids);

      const profMap = new Map((profs || []).map((p) => [p.id, p]));

      const merged: LeaderboardEntry[] = (xpRows as any[]).map((r, idx) => {
        const p = profMap.get(r.user_id);
        return {
          user_id: r.user_id,
          full_name: p?.full_name || 'Usuário',
          avatar_url: p?.avatar_url || null,
          main_course: p?.main_course || null,
          total_xp: r.total_xp,
          level: r.level,
          current_streak: r.current_streak ?? 0,
          position: idx + 1,
        };
      });

      setGlobal(merged);
    } else {
      const startDate = getPeriodStart(period);
      if (!startDate) {
        setGlobal([]);
        setLoading(false);
        return;
      }

      const { data: txs } = await supabase
        .from('xp_transactions')
        .select('user_id, xp_amount')
        .gte('created_at', startDate.toISOString());

      if (!txs || txs.length === 0) {
        setGlobal([]);
        setLoading(false);
        return;
      }

      const totals = new Map<string, number>();
      txs.forEach((t) => {
        totals.set(t.user_id, (totals.get(t.user_id) || 0) + t.xp_amount);
      });

      const sorted = Array.from(totals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 100);

      const ids = sorted.map(([id]) => id);
      const [{ data: profs }, { data: streaks }] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, avatar_url, main_course')
          .in('id', ids),
        supabase
          .from('user_xp')
          .select('user_id, current_streak' as any)
          .in('user_id', ids),
      ]);

      const profMap = new Map((profs || []).map((p) => [p.id, p]));
      const streakMap = new Map(((streaks as any[]) || []).map((s) => [s.user_id, s.current_streak ?? 0]));

      const merged: LeaderboardEntry[] = sorted.map(([userId, xp], idx) => {
        const p = profMap.get(userId);
        return {
          user_id: userId,
          full_name: p?.full_name || 'Usuário',
          avatar_url: p?.avatar_url || null,
          main_course: p?.main_course || null,
          total_xp: xp,
          level: calculateLevel(xp),
          current_streak: streakMap.get(userId) ?? 0,
          position: idx + 1,
        };
      });

      setGlobal(merged);
    }

    setLoading(false);
  };

  const byCourse = useMemo(() => {
    if (!courseFilter) return [];
    return global
      .filter((m) => m.main_course === courseFilter)
      .map((m, idx) => ({ ...m, position: idx + 1 }));
  }, [global, courseFilter]);

  const periodOptions: { value: Period; label: string }[] = [
    { value: 'all', label: 'Geral' },
    { value: 'monthly', label: 'Este Mês' },
    { value: 'semester', label: 'Este Semestre' },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-2">
          <Trophy className="h-8 w-8 text-primary" />
          Ranking
        </h1>
        <p className="text-muted-foreground">Os estudantes mais engajados da plataforma</p>
      </div>

      {/* Period selector */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="inline-flex items-center gap-1 p-1 bg-muted rounded-full">
          {periodOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPeriod(opt.value)}
              className={cn(
                'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
                period === opt.value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {period !== 'all' && (
          <Badge variant="outline" className="gap-1.5 py-1.5 px-3">
            <Calendar className="h-3.5 w-3.5" />
            {getPeriodLabel(period)}
          </Badge>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="global">Global</TabsTrigger>
          <TabsTrigger value="course">Por Curso</TabsTrigger>
        </TabsList>

        <TabsContent value="global">
          {loading ? (
            <div className="space-y-2">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : global.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center text-muted-foreground">
                {period === 'all'
                  ? 'Ainda não há dados de ranking. Participe de eventos para começar!'
                  : 'Nenhum XP foi ganho neste período ainda.'}
              </CardContent>
            </Card>
          ) : (
            <LeaderboardTable entries={global} currentUserId={user?.id} />
          )}
        </TabsContent>

        <TabsContent value="course" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {COURSES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCourseFilter(c.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  courseFilter === c.id
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card border-border hover:bg-accent'
                }`}
              >
                {c.icon} {c.label}
              </button>
            ))}
          </div>

          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : byCourse.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center text-muted-foreground">
                {courseFilter ? 'Nenhum estudante com XP nesse curso ainda.' : 'Selecione um curso.'}
              </CardContent>
            </Card>
          ) : (
            <LeaderboardTable entries={byCourse} currentUserId={user?.id} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
