import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Trophy, Lock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface CatalogItem {
  id: string;
  name: string;
  description: string;
  icon: string;
}

interface EarnedItem {
  achievement_id: string;
  earned_at: string;
}

export function GroupAchievementsTab({ studyGroupId }: { studyGroupId?: string }) {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [earned, setEarned] = useState<EarnedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studyGroupId) return;
    (async () => {
      const [catRes, earnedRes] = await Promise.all([
        (supabase as any).from('group_achievements').select('id, name, description, icon'),
        (supabase as any)
          .from('study_group_achievements')
          .select('achievement_id, earned_at')
          .eq('study_group_id', studyGroupId),
      ]);
      setCatalog((catRes.data as CatalogItem[]) || []);
      setEarned((earnedRes.data as EarnedItem[]) || []);
      setLoading(false);
    })();
  }, [studyGroupId]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Carregando conquistas...</p>;
  }

  const earnedMap = new Map(earned.map((e) => [e.achievement_id, e.earned_at]));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Conquistas do grupo
        </h2>
        <p className="text-sm text-muted-foreground">
          {earned.length} de {catalog.length} desbloqueadas. Conquistas são concedidas por
          <strong> realizar </strong>eventos.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {catalog.map((item) => {
          const earnedAt = earnedMap.get(item.id);
          const isEarned = !!earnedAt;
          return (
            <Card
              key={item.id}
              className={
                isEarned
                  ? 'border-primary/40 bg-gradient-to-br from-primary/5 to-transparent'
                  : 'border-border/50 opacity-60'
              }
            >
              <CardContent className="p-4 flex items-start gap-3">
                <div className="text-3xl">{isEarned ? item.icon : <Lock className="h-7 w-7 text-muted-foreground" />}</div>
                <div className="min-w-0">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                  {isEarned && (
                    <p className="text-[11px] text-primary mt-1">
                      Desbloqueado em {format(new Date(earnedAt), 'dd/MM/yyyy', { locale: ptBR })}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
