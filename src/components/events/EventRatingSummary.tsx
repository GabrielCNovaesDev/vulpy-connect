import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EventRatingSummaryProps {
  averageRating: number;
  totalRatings: number;
  size?: 'sm' | 'md';
}

export function EventRatingSummary({ averageRating, totalRatings, size = 'md' }: EventRatingSummaryProps) {
  const starSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  
  if (totalRatings === 0) {
    return (
      <div className="flex items-center gap-1 text-muted-foreground">
        <Star className={cn(starSize)} />
        <span className="text-sm">Sem avaliações</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              starSize,
              averageRating >= star
                ? 'fill-amber-400 text-amber-400'
                : averageRating >= star - 0.5
                ? 'fill-amber-400/50 text-amber-400'
                : 'text-muted-foreground'
            )}
          />
        ))}
      </div>
      <span className="text-sm font-medium">{averageRating.toFixed(1)}</span>
      <span className="text-sm text-muted-foreground">({totalRatings})</span>
    </div>
  );
}
