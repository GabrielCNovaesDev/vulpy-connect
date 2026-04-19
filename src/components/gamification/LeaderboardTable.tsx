import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Crown, Medal, Trophy, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COURSES } from '@/lib/constants';

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  main_course: string | null;
  total_xp: number;
  level: number;
  position: number;
  current_streak?: number;
}

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}

function PositionIcon({ pos }: { pos: number }) {
  if (pos === 1) return <Crown className="h-5 w-5 text-yellow-500" />;
  if (pos === 2) return <Medal className="h-5 w-5 text-slate-400" />;
  if (pos === 3) return <Trophy className="h-5 w-5 text-amber-700" />;
  return <span className="text-sm font-bold text-muted-foreground">#{pos}</span>;
}

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function courseLabel(id: string | null) {
  if (!id) return null;
  return COURSES.find((c) => c.id === id)?.label;
}

export function LeaderboardTable({ entries, currentUserId }: LeaderboardTableProps) {
  return (
    <div className="space-y-2">
      {entries.map((e) => {
        const isCurrent = e.user_id === currentUserId;
        const isTop3 = e.position <= 3;
        return (
          <div
            key={e.user_id}
            className={cn(
              'flex items-center gap-4 p-3 rounded-lg border transition-colors',
              isCurrent && 'border-primary/50 bg-primary/5',
              !isCurrent && isTop3 && 'border-border/80 bg-card',
              !isCurrent && !isTop3 && 'border-border/50 bg-card/50'
            )}
          >
            <div className="w-8 flex justify-center">
              <PositionIcon pos={e.position} />
            </div>
            <Avatar className="h-10 w-10 border-2 border-primary/20">
              <AvatarImage src={e.avatar_url || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {getInitials(e.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold truncate">
                  {e.full_name} {isCurrent && <span className="text-xs text-primary">(Você)</span>}
                </p>
              </div>
              {courseLabel(e.main_course) && (
                <p className="text-xs text-muted-foreground">{courseLabel(e.main_course)}</p>
              )}
            </div>
            {typeof e.current_streak === 'number' && e.current_streak > 0 && (
              <div className="hidden sm:flex items-center gap-1 text-amber-500" title={`${e.current_streak} semanas de streak`}>
                <Flame className="h-4 w-4 fill-amber-500" />
                <span className="text-sm font-bold">{e.current_streak}</span>
              </div>
            )}
            <div className="text-right">
              <Badge variant="outline" className="mb-1">Nv {e.level}</Badge>
              <p className="text-sm font-bold text-primary">
                {e.total_xp.toLocaleString('pt-BR')} XP
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
