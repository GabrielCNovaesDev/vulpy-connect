import { Seo } from '@/components/seo/Seo';
import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { EventCard } from '@/components/events/EventCard';
import { EventFilters } from '@/components/events/EventFilters';
import { AdvancedFilters } from '@/components/events/AdvancedFilters';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { Calendar, History } from 'lucide-react';
import { DateRange } from 'react-day-picker';

interface Event {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  area: string;
  tags?: string[];
  modality: string;
  event_date: string;
  location: string | null;
  workload_hours: number;
  price: number;
  status: string;
  study_group_id: string;
  study_groups: {
    name: string;
    logo_url: string | null;
  };
}

export default function Events() {
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [pastEvents, setPastEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectedModality, setSelectedModality] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
  // Advanced filters
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [workloadRange, setWorkloadRange] = useState<[number, number]>([1, 20]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const { profile } = useAuth();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    // Fetch upcoming events
    const { data: upcoming, error: upcomingError } = await supabase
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

    if (!upcomingError && upcoming) {
      setUpcomingEvents(upcoming as Event[]);
    }

    // Fetch past events
    const { data: past, error: pastError } = await supabase
      .from('events')
      .select(`
        *,
        study_groups (
          name,
          logo_url
        )
      `)
      .in('status', ['published', 'ongoing', 'completed'])
      .lt('event_date', new Date().toISOString())
      .order('event_date', { ascending: false })
      .limit(50);

    if (!pastError && past) {
      setPastEvents(past as Event[]);
    }

    setLoading(false);
  };

  const filterEvents = (events: Event[]) => {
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

      // Subcategory filter
      if (selectedSubcategory && selectedSubcategory !== 'all') {
        if (!event.tags || !event.tags.includes(selectedSubcategory)) {
          return false;
        }
      }

      // Date range filter
      if (dateRange?.from) {
        const eventDate = new Date(event.event_date);
        if (eventDate < dateRange.from) return false;
        if (dateRange.to && eventDate > dateRange.to) return false;
      }

      // Workload range filter
      if (event.workload_hours < workloadRange[0] || event.workload_hours > workloadRange[1]) {
        return false;
      }

      // Study group filter
      if (selectedGroup && selectedGroup !== 'all' && event.study_group_id !== selectedGroup) {
        return false;
      }

      return true;
    });
  };

  const filteredUpcoming = useMemo(
    () => filterEvents(upcomingEvents),
    [upcomingEvents, searchQuery, selectedArea, selectedModality, selectedPrice, selectedSubcategory, dateRange, workloadRange, selectedGroup]
  );
  const filteredPast = useMemo(
    () => filterEvents(pastEvents),
    [pastEvents, searchQuery, selectedArea, selectedModality, selectedPrice, selectedSubcategory, dateRange, workloadRange, selectedGroup]
  );

  const renderEventGrid = (events: Event[], isPast: boolean = false) => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="space-y-4">
              <Skeleton className="h-40 w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      );
    }

    if (events.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
            {isPast ? (
              <History className="h-10 w-10 text-muted-foreground" />
            ) : (
              <Calendar className="h-10 w-10 text-muted-foreground" />
            )}
          </div>
          <h3 className="text-xl font-semibold mb-2">
            {isPast ? 'Nenhum evento passado encontrado' : 'Nenhum evento encontrado'}
          </h3>
          <p className="text-muted-foreground max-w-md">
            {isPast 
              ? 'Não há eventos passados com os filtros selecionados.'
              : 'Não encontramos eventos com os filtros selecionados. Tente ajustar sua busca.'
            }
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event) => (
          <EventCard key={event.id} event={event} isPast={isPast} />
        ))}
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Seo
        title="Eventos Acadêmicos e Workshops Universitários | Vulpy"
        description="Descubra eventos, aulas e workshops promovidos por grupos de estudo universitários. Inscreva-se e garanta certificados validados."
        path="/eventos"
      />
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold mb-2">Descobrir Eventos</h1>
        <p className="text-muted-foreground">
          Encontre os melhores eventos acadêmicos para expandir seu conhecimento
        </p>
      </div>

      <div className="space-y-4 mb-8">
        <EventFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedArea={selectedArea}
          onAreaChange={(area) => {
            setSelectedArea(area);
            // Clear subcategory when area changes
            if (area !== selectedArea) {
              setSelectedSubcategory(null);
            }
          }}
          selectedModality={selectedModality}
          onModalityChange={setSelectedModality}
          selectedPrice={selectedPrice}
          onPriceChange={setSelectedPrice}
          selectedSubcategory={selectedSubcategory}
          onSubcategoryChange={setSelectedSubcategory}
          mainCourse={profile?.main_course}
        />
        <AdvancedFilters
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          workloadRange={workloadRange}
          onWorkloadRangeChange={setWorkloadRange}
          selectedGroup={selectedGroup}
          onGroupChange={setSelectedGroup}
        />
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upcoming" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Próximos ({filteredUpcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Histórico ({filteredPast.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {renderEventGrid(filteredUpcoming)}
        </TabsContent>

        <TabsContent value="past">
          {renderEventGrid(filteredPast, true)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
