import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar, MapPin, Video, Clock, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { SubcategoryBadges } from './SubcategoryBadges';
interface EventCardProps {
  event: {
    id: string;
    title: string;
    description: string | null;
    cover_image_url: string | null;
    area: string;
    tags?: string[];
    modality: string;
    visibility?: string;
    event_date: string;
    location: string | null;
    workload_hours: number;
    price: number;
    study_groups?: {
      name: string;
      logo_url: string | null;
    };
  };
  showActions?: boolean;
  isPast?: boolean;
}

const placeholderImages = [
  'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=400&h=200&fit=crop',
  'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&h=200&fit=crop',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&h=200&fit=crop',
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=400&h=200&fit=crop',
];

export function EventCard({ event, showActions = true, isPast = false }: EventCardProps) {
  const imageUrl = event.cover_image_url || placeholderImages[Math.floor(Math.random() * placeholderImages.length)];
  const isFree = Number(event.price) === 0;
  const eventDate = new Date(event.event_date);

  return (
    <Card className={cn(
      "overflow-hidden group hover:shadow-xl transition-all duration-300 border-border/50 animate-fade-in",
      isPast && "opacity-75"
    )}>
      <div className="relative h-40 overflow-hidden">
        <img
          src={imageUrl}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        
        <div className="absolute top-3 left-3 flex gap-2 flex-wrap max-w-[65%]">
          {event.visibility === 'internal' && (
            <Badge className="bg-foreground/80 text-background">
              Interno do grupo
            </Badge>
          )}
          {isPast && (
            <Badge variant="secondary" className="bg-muted text-muted-foreground">
              Encerrado
            </Badge>
          )}
          <Badge className="bg-primary text-primary-foreground">
            {event.area}
          </Badge>
          <Badge 
            variant="secondary" 
            className={cn(
              event.modality === 'online' 
                ? 'bg-blue-500/90 text-white' 
                : 'bg-orange-500/90 text-white'
            )}
          >
            {event.modality === 'online' ? 'Online' : event.modality === 'presencial' ? 'Presencial' : 'Híbrido'}
          </Badge>
        </div>

        <div className="absolute top-3 right-3">
          <Badge 
            className={cn(
              isFree 
                ? 'bg-success text-success-foreground' 
                : 'bg-amber-500 text-white'
            )}
          >
            {isFree ? 'Gratuito' : `R$ ${Number(event.price).toFixed(2)}`}
          </Badge>
        </div>
      </div>

      <CardContent className="p-4">
        <h3 className="font-display font-bold text-lg line-clamp-2 mb-2 group-hover:text-primary transition-colors">
          {event.title}
        </h3>
        
        {event.study_groups && (
          <p className="text-sm text-muted-foreground mb-2">
            por <span className="font-medium text-foreground">{event.study_groups.name}</span>
          </p>
        )}

        {event.tags && event.tags.length > 0 && (
          <SubcategoryBadges 
            subcategories={event.tags} 
            maxVisible={3} 
            className="mb-3"
          />
        )}

        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span>{format(eventDate, "dd 'de' MMMM, HH:mm", { locale: ptBR })}</span>
          </div>
          
          {event.modality === 'online' ? (
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-primary" />
              <span>Transmissão Online</span>
            </div>
          ) : event.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="line-clamp-1">{event.location}</span>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <span>{event.workload_hours}h de carga horária</span>
          </div>
        </div>
      </CardContent>

      {showActions && (
        <CardFooter className="p-4 pt-0">
          <Button asChild className="w-full gradient-primary">
            <Link to={`/evento/${event.id}`}>Ver Detalhes</Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
