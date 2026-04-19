import { useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useUserXP } from '@/hooks/useUserXP';
import { useAchievements } from '@/hooks/useAchievements';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { XPProgressBar } from '@/components/gamification/XPProgressBar';
import { AchievementCard } from '@/components/gamification/AchievementCard';
import { Trophy, Sparkles, Lock } from 'lucide-react';
import { COURSES } from '@/lib/constants';

export default function Achievements() {
  const { profile } = useAuth();
  const { xp, progress, loading: xpLoading } = useUserXP();
  const { achievements, unlocked, isUnlocked, loading } = useAchievements();
  const [tab, setTab] = useState('all');

  const earnedMap = useMemo(() => {
    const m: Record<string, string> = {};
    unlocked.forEach((u) => (m[u.achievement_id] = u.earned_at));
    return m;
  }, [unlocked]);

  const filtered = useMemo(() => {
    if (tab === 'all') return achievements;
    if (tab === 'general') return achievements.filter((a) => a.category === 'general');
    if (tab === 'mine') {
      return achievements.filter(
        (a) => a.category === 'general' || (profile?.main_course && a.category === profile.main_course)
      );
    }
    if (tab === 'unlocked') return achievements.filter((a) => isUnlocked(a.id));
    return achievements.filter((a) => a.category === tab);
  }, [tab, achievements, isUnlocked, profile?.main_course]);

  const unlockedCount = unlocked.length;
  const totalCount = achievements.length;

  if (loading || xpLoading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-10 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-2">
          <Trophy className="h-8 w-8 text-primary" />
          Conquistas
        </h1>
        <p className="text-muted-foreground">
          Acompanhe seu progresso e desbloqueie novas conquistas
        </p>
      </div>

      {/* Progress Card */}
      <Card className="mb-6 border-border/50 bg-gradient-to-br from-primary/5 to-success/5">
        <CardContent className="p-6 grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <XPProgressBar
              totalXp={xp.total_xp}
              level={xp.level}
              percent={progress.percent}
              xpToNextLevel={progress.xpToNextLevel}
              xpInLevel={progress.xpInLevel}
              xpNeededForLevel={progress.xpNeededForLevel}
            />
          </div>
          <div className="flex justify-center md:justify-end">
            <div className="text-center px-6 py-4 rounded-2xl bg-card border border-border/50">
              <Sparkles className="h-6 w-6 text-primary mx-auto mb-1" />
              <p className="text-2xl font-bold">
                {unlockedCount}<span className="text-muted-foreground text-lg">/{totalCount}</span>
              </p>
              <p className="text-xs text-muted-foreground">Conquistas</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="all">Todas ({totalCount})</TabsTrigger>
          <TabsTrigger value="unlocked">Desbloqueadas ({unlockedCount})</TabsTrigger>
          <TabsTrigger value="general">Gerais</TabsTrigger>
          {profile?.main_course && (
            <TabsTrigger value="mine">Meu Curso</TabsTrigger>
          )}
          {COURSES.map((c) => (
            <TabsTrigger key={c.id} value={c.id}>
              {c.icon} {c.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={tab}>
          {filtered.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Nenhuma conquista nessa categoria ainda.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <AchievementCard
                  key={a.id}
                  achievement={a}
                  unlocked={isUnlocked(a.id)}
                  earnedAt={earnedMap[a.id]}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
