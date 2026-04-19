import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { LeaderboardTable, type LeaderboardEntry } from '@/components/gamification/LeaderboardTable';
import { COURSES } from '@/lib/constants';
import { Trophy } from 'lucide-react';

export default function Ranking() {
  const { user, profile } = useAuth();
  const [global, setGlobal] = useState<LeaderboardEntry[]>([]);
  const [byCourse, setByCourse] = useState<LeaderboardEntry[]>([]);
  const [tab, setTab] = useState('global');
  const [loading, setLoading] = useState(true);
  const [courseFilter, setCourseFilter] = useState<string | null>(profile?.main_course || null);

  useEffect(() => {
    setCourseFilter(profile?.main_course || null);
  }, [profile?.main_course]);

  useEffect(() => {
    fetchRanking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseFilter]);

  const fetchRanking = async () => {
    setLoading(true);
    // Global ranking: get user_xp, then fetch profiles separately
    const { data: xpRows } = await supabase
      .from('user_xp')
      .select('user_id, total_xp, level')
      .order('total_xp', { ascending: false })
      .limit(100);

    if (xpRows && xpRows.length > 0) {
      const ids = xpRows.map((r) => r.user_id);
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, main_course')
        .in('id', ids);

      const profMap = new Map((profs || []).map((p) => [p.id, p]));

      const merged: LeaderboardEntry[] = xpRows.map((r, idx) => {
        const p = profMap.get(r.user_id);
        return {
          user_id: r.user_id,
          full_name: p?.full_name || 'Usuário',
          avatar_url: p?.avatar_url || null,
          main_course: p?.main_course || null,
          total_xp: r.total_xp,
          level: r.level,
          position: idx + 1,
        };
      });

      setGlobal(merged);

      if (courseFilter) {
        const filtered = merged
          .filter((m) => m.main_course === courseFilter)
          .map((m, idx) => ({ ...m, position: idx + 1 }));
        setByCourse(filtered);
      } else {
        setByCourse([]);
      }
    } else {
      setGlobal([]);
      setByCourse([]);
    }
    setLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-2">
          <Trophy className="h-8 w-8 text-primary" />
          Ranking
        </h1>
        <p className="text-muted-foreground">Os estudantes mais engajados da plataforma</p>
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
                Ainda não há dados de ranking. Participe de eventos para começar!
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
