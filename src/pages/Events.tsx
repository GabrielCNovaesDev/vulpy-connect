import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { EventCard } from '@/components/events/EventCard';
import { EventFilters } from '@/components/events/EventFilters';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar } from 'lucide-react';

interface Event {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  area: string;
  modality: string;
  event_date: string;
  location: string | null;
  workload_hours: number;
  price: number;
  study_groups: {
    name: string;
    logo_url: string | null;
  };
}

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectedModality, setSelectedModality] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);
  const { profile } = useAuth();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        study_groups (
          name,
          logo_url
        )
      `)
      .in('status', ['published', 'ongoing'])
      .gte('event_date', new Date().toISOString())
      .order('event_date', { ascending: true });

    if (!error && data) {
      setEvents(data as Event[]);
    }
    setLoading(false);
  };

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          event.title.toLowerCase().includes(query) ||
          event.description?.toLowerCase().includes(query) ||
          event.area.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Area filter
      if (selectedArea && selectedArea !== 'all' && event.area !== selectedArea) {
        return false;
      }

      // Modality filter
      if (selectedModality && selectedModality !== 'all' && event.modality !== selectedModality) {
        return false;
      }

      // Price filter
      if (selectedPrice && selectedPrice !== 'all') {
        const isFree = Number(event.price) === 0;
        if (selectedPrice === 'free' && !isFree) return false;
        if (selectedPrice === 'paid' && isFree) return false;
      }

      return true;
    });
  }, [events, searchQuery, selectedArea, selectedModality, selectedPrice]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold mb-2">Descobrir Eventos</h1>
        <p className="text-muted-foreground">
          Encontre os melhores eventos acadêmicos para expandir seu conhecimento
        </p>
      </div>

      <div className="mb-8">
        <EventFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedArea={selectedArea}
          onAreaChange={setSelectedArea}
          selectedModality={selectedModality}
          onModalityChange={setSelectedModality}
          selectedPrice={selectedPrice}
          onPriceChange={setSelectedPrice}
          mainCourse={profile?.main_course}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-40 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
            <Calendar className="h-10 w-10 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Nenhum evento encontrado</h3>
          <p className="text-muted-foreground max-w-md">
            Não encontramos eventos com os filtros selecionados. Tente ajustar sua busca.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
