import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { EventCard } from '@/components/events/EventCard';
import { FollowButton } from '@/components/groups/FollowButton';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Calendar, Award, Heart, Linkedin, Github } from 'lucide-react';

interface StudyGroup {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  area: string;
  created_at: string;
  owner_id: string;
}

interface OwnerProfile {
  linkedin_url: string | null;
  github_url: string | null;
}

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
  status: string;
  study_groups: {
    name: string;
    logo_url: string | null;
  };
}

export default function GroupProfile() {
  const { groupId } = useParams<{ groupId: string }>();
  const [group, setGroup] = useState<StudyGroup | null>(null);
  const [ownerSocial, setOwnerSocial] = useState<OwnerProfile | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalEvents: 0, totalParticipants: 0, totalHours: 0, followers: 0 });

  useEffect(() => {
    if (groupId) {
      fetchGroupData();
    }
  }, [groupId]);

  const fetchGroupData = async () => {
    // Fetch group info
    const { data: groupData, error: groupError } = await supabase
      .from('study_groups')
      .select('*')
      .eq('id', groupId)
      .maybeSingle();

    if (groupError || !groupData) {
      setLoading(false);
      return;
    }

    setGroup(groupData);

    // Fetch owner's social links
    const { data: ownerData } = await supabase
      .from('profiles')
      .select('linkedin_url, github_url' as any)
      .eq('id', groupData.owner_id)
      .maybeSingle();

    if (ownerData) setOwnerSocial(ownerData as any);

    // Fetch events
    const { data: eventsData } = await supabase
      .from('events')
      .select(`
        *,
        study_groups (
          name,
          logo_url
        )
      `)
      .eq('study_group_id', groupId)
      .in('status', ['published', 'ongoing', 'completed'])
      .order('event_date', { ascending: false });

    if (eventsData) {
      setEvents(eventsData as Event[]);

      // Calculate stats
      let totalParticipants = 0;
      for (const event of eventsData) {
        const { count } = await supabase
          .from('event_registrations')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', event.id);
        totalParticipants += count || 0;
      }

      // Get followers count
      const { count: followersCount } = await supabase
        .from('group_followers')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId);

      setStats({
        totalEvents: eventsData.length,
        totalParticipants,
        totalHours: eventsData.reduce((acc, e) => acc + e.workload_hours, 0),
        followers: followersCount || 0,
      });
    }

    setLoading(false);
  };

  const handleFollowChange = () => {
    setStats((prev) => ({
      ...prev,
      followers: prev.followers + (stats.followers ? -1 : 1),
    }));
  };

  const upcomingEvents = events.filter(
    (e) => new Date(e.event_date) >= new Date() && e.status !== 'completed'
  );

  const pastEvents = events.filter(
    (e) => new Date(e.event_date) < new Date() || e.status === 'completed'
  );

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-6 mb-8">
          <Skeleton className="w-24 h-24 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Grupo não encontrado</h1>
        <p className="text-muted-foreground mb-6">
          Este grupo de estudo não existe ou foi removido.
        </p>
        <Link to="/eventos" className="text-primary hover:underline">
          Explorar eventos
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="gradient-hero text-white py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shrink-0">
              {group.logo_url ? (
                <img
                  src={group.logo_url}
                  alt={group.name}
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <Users className="h-12 w-12 text-white" />
              )}
            </div>
            <div className="text-center md:text-left flex-1">
              <h1 className="text-3xl font-display font-bold mb-2">{group.name}</h1>
              {group.description && (
                <p className="text-white/80 max-w-2xl mb-3">{group.description}</p>
              )}
              <div className="flex items-center gap-3 justify-center md:justify-start flex-wrap">
                <Badge className="bg-white/20 text-white hover:bg-white/30">
                  {group.area}
                </Badge>
                <span className="flex items-center gap-1 text-white/80 text-sm">
                  <Heart className="h-4 w-4" />
                  {stats.followers} seguidores
                </span>
                {ownerSocial?.linkedin_url && (
                  <a
                    href={ownerSocial.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-white/80 hover:text-white text-sm transition-colors"
                    aria-label="LinkedIn do responsável"
                  >
                    <Linkedin className="h-4 w-4" />
                    LinkedIn
                  </a>
                )}
                {ownerSocial?.github_url && (
                  <a
                    href={ownerSocial.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-white/80 hover:text-white text-sm transition-colors"
                    aria-label="GitHub do responsável"
                  >
                    <Github className="h-4 w-4" />
                    GitHub
                  </a>
                )}
              </div>
            </div>
            <FollowButton groupId={group.id} onFollowChange={handleFollowChange} />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 -mt-6 md:-mt-12">
          <div className="bg-card rounded-xl border border-border/50 p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <Calendar className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalEvents}</p>
                <p className="text-sm text-muted-foreground">Eventos realizados</p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border/50 p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
                <Users className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalParticipants}</p>
                <p className="text-sm text-muted-foreground">Participantes</p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border/50 p-6 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalHours}h</p>
                <p className="text-sm text-muted-foreground">Horas certificadas</p>
              </div>
            </div>
          </div>
        </div>

        {/* Events */}
        <Tabs defaultValue="upcoming" className="space-y-6">
          <TabsList>
            <TabsTrigger value="upcoming">
              Próximos ({upcomingEvents.length})
            </TabsTrigger>
            <TabsTrigger value="past">
              Realizados ({pastEvents.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming">
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-12 bg-muted/50 rounded-xl">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento próximo</h3>
                <p className="text-muted-foreground">
                  Fique de olho, novos eventos serão anunciados em breve!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past">
            {pastEvents.length === 0 ? (
              <div className="text-center py-12 bg-muted/50 rounded-xl">
                <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento realizado ainda</h3>
                <p className="text-muted-foreground">
                  Os eventos concluídos aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pastEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
