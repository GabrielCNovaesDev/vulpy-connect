import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface EventRatingProps {
  eventId: string;
  userId: string;
  existingRating?: { rating: number; comment: string | null };
  onRated?: () => void;
}

export function EventRating({ eventId, userId, existingRating, onRated }: EventRatingProps) {
  const [rating, setRating] = useState(existingRating?.rating || 0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState(existingRating?.comment || '');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: 'Selecione uma nota', variant: 'destructive' });
      return;
    }

    setLoading(true);
    const { error } = existingRating
      ? await supabase.from('event_ratings').update({ rating, comment }).eq('event_id', eventId).eq('user_id', userId)
      : await supabase.from('event_ratings').insert({ event_id: eventId, user_id: userId, rating, comment });

    setLoading(false);

    if (error) {
      toast({ title: 'Erro ao enviar avaliação', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: existingRating ? 'Avaliação atualizada!' : 'Avaliação enviada!' });
      onRated?.();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            onClick={() => setRating(star)}
            className="p-1 transition-transform hover:scale-110"
          >
            <Star
              className={cn(
                'h-8 w-8 transition-colors',
                (hoveredRating || rating) >= star
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-muted-foreground'
              )}
            />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">
          {rating > 0 ? `${rating}/5` : 'Selecione'}
        </span>
      </div>

      <Textarea
        placeholder="Deixe um comentário (opcional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
      />

      <Button onClick={handleSubmit} disabled={loading} className="gradient-primary">
        {loading ? 'Enviando...' : existingRating ? 'Atualizar Avaliação' : 'Enviar Avaliação'}
      </Button>
    </div>
  );
}
