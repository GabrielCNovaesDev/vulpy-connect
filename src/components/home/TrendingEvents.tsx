import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '@/components/ui/carousel';
import { TrendingUp, Users, Calendar, Clock, ArrowRight, Flame } from 'lucide-react';

const trendingEvents = [
  {
    id: '1',
    title: 'Masterclass: Inteligência Artificial na Medicina',
    group: 'Liga de Inovação Médica',
    date: '15 Jan 2026',
    workload: 4,
    registrations: 187,
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=250&fit=crop',
    hot: true,
  },
  {
    id: '2',
    title: 'Workshop de Direito Digital',
    group: 'Núcleo Jurídico Tech',
    date: '18 Jan 2026',
    workload: 6,
    registrations: 142,
    image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&h=250&fit=crop',
    hot: true,
  },
  {
    id: '3',
    title: 'Seminário de Engenharia Sustentável',
    group: 'GE Sustentabilidade',
    date: '20 Jan 2026',
    workload: 8,
    registrations: 98,
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&h=250&fit=crop',
    hot: false,
  },
  {
    id: '4',
    title: 'Bootcamp de Finanças Pessoais',
    group: 'Liga de Economia',
    date: '22 Jan 2026',
    workload: 10,
    registrations: 210,
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=250&fit=crop',
    hot: true,
  },
];

export function TrendingEvents() {
  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-destructive/10 rounded-xl flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h2 className="text-2xl font-display font-bold">Em Alta 🔥</h2>
              <p className="text-sm text-muted-foreground">Eventos com mais inscrições agora</p>
            </div>
          </div>
          <Button variant="ghost" asChild>
            <Link to="/eventos">
              Ver todos <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>

        <Carousel
          opts={{
            align: 'start',
            loop: true,
          }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {trendingEvents.map((event) => (
              <CarouselItem key={event.id} className="pl-4 md:basis-1/2 lg:basis-1/3">
                <Card className="border-border/50 overflow-hidden group hover:shadow-lg transition-all">
                  <div className="relative">
                    <img
                      src={event.image}
                      alt={event.title}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {event.hot && (
                      <Badge className="absolute top-3 left-3 bg-destructive text-destructive-foreground">
                        <Flame className="h-3 w-3 mr-1" />
                        Hot
                      </Badge>
                    )}
                    <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1 text-xs font-medium">
                      <Users className="h-3 w-3" />
                      {event.registrations} inscritos
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <p className="text-xs text-primary font-medium mb-1">{event.group}</p>
                    <h3 className="font-semibold line-clamp-2 mb-3">{event.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {event.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {event.workload}h
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -left-4" />
          <CarouselNext className="hidden md:flex -right-4" />
        </Carousel>
      </div>
    </section>
  );
}
