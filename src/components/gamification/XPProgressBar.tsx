import { Progress } from '@/components/ui/progress';
import { getLevelTitle } from '@/lib/gamification';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface XPProgressBarProps {
  totalXp: number;
  level: number;
  percent: number;
  xpToNextLevel: number;
  xpInLevel: number;
  xpNeededForLevel: number;
  compact?: boolean;
  className?: string;
}

export function XPProgressBar({
  totalXp,
  level,
  percent,
  xpToNextLevel,
  xpInLevel,
  xpNeededForLevel,
  compact = false,
  className,
}: XPProgressBarProps) {
  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 border border-primary/20">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-bold text-primary">Nv {level}</span>
        </div>
        <div className="flex-1 min-w-[60px]">
          <Progress value={percent} className="h-1.5" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-end justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold shadow-md">
            {level}
          </div>
          <div>
            <p className="font-semibold text-sm leading-tight">{getLevelTitle(level)}</p>
            <p className="text-xs text-muted-foreground">{totalXp.toLocaleString('pt-BR')} XP total</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Próximo nível</p>
          <p className="text-sm font-semibold">{xpToNextLevel.toLocaleString('pt-BR')} XP</p>
        </div>
      </div>
      <Progress value={percent} className="h-2.5" />
      <p className="text-xs text-muted-foreground text-center">
        {xpInLevel.toLocaleString('pt-BR')} / {xpNeededForLevel.toLocaleString('pt-BR')} XP
      </p>
    </div>
  );
}
