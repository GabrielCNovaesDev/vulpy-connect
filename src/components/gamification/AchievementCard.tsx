import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Lock, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Achievement } from '@/hooks/useAchievements';

interface AchievementCardProps {
  achievement: Achievement;
  unlocked: boolean;
  earnedAt?: string;
}

export function AchievementCard({ achievement, unlocked, earnedAt }: AchievementCardProps) {
  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all border-border/50',
        unlocked
          ? 'bg-gradient-to-br from-primary/5 to-success/5 border-primary/30 shadow-md hover:shadow-lg'
          : 'opacity-60 grayscale hover:opacity-80 hover:grayscale-0'
      )}
    >
      <CardContent className="p-4 flex items-start gap-3">
        <div
          className={cn(
            'shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border-2',
            unlocked
              ? 'bg-gradient-to-br from-primary/20 to-success/20 border-primary/40'
              : 'bg-muted border-border'
          )}
        >
          {unlocked ? achievement.icon : <Lock className="h-6 w-6 text-muted-foreground" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold leading-tight">{achievement.name}</h4>
            <Badge variant={unlocked ? 'default' : 'secondary'} className="shrink-0 text-xs">
              <Sparkles className="h-3 w-3 mr-1" />
              {achievement.xp_reward}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {achievement.description}
          </p>
          {unlocked && earnedAt && (
            <p className="text-[10px] text-success mt-2 font-medium">
              ✓ Desbloqueada em {new Date(earnedAt).toLocaleDateString('pt-BR')}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
