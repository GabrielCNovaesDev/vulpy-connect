import { Seo } from '@/components/seo/Seo';
import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Calendar, Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { COURSES } from '@/lib/constants';

interface Group {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  area: string;
  owner_id: string;
  events_count: number;
  followers_count: number;
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const getAreaLabel = (areaId: string) => {
  const course = COURSES.find((c) => c.id === areaId);
  return course ? `${course.icon} ${course.label}` : areaId;
};

export default function ExploreGroups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<string>('all');

  useEffect(() => {
    document.title = 'Explorar Grupos | Vulpy';
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    setLoading(true);

    const { data: groupsData } = await supabase
      .from('study_groups')
      .select('id, name, description, logo_url, area, owner_id')
      .order('created_at', { ascending: false });

    if (!groupsData) {
      setGroups([]);
      setLoading(false);
      return;
    }

    const groupIds = groupsData.map((g) => g.id);

    const [{ data: events }, { data: followers }] = await Promise.all([
      supabase
        .from('events')
        .select('study_group_id')
        .eq('status', 'completed')
        .in('study_group_id', groupIds),
      supabase
        .from('group_followers')
        .select('group_id')
        .in('group_id', groupIds),
    ]);

    const eventsCount = new Map<string, number>();
    events?.forEach((e) => {
      eventsCount.set(e.study_group_id, (eventsCount.get(e.study_group_id) || 0) + 1);
    });

    const followersCount = new Map<string, number>();
    followers?.forEach((f) => {
      followersCount.set(f.group_id, (followersCount.get(f.group_id) || 0) + 1);
    });

    setGroups(
      groupsData.map((g) => ({
        ...g,
        events_count: eventsCount.get(g.id) || 0,
        followers_count: followersCount.get(g.id) || 0,
      }))
    );
    setLoading(false);
  };

  const filteredGroups = useMemo(() => {
    return groups.filter((g) => {
      const matchesSearch = g.name.toLowerCase().includes(search.toLowerCase());
      const matchesArea = areaFilter === 'all' || g.area === areaFilter;
      return matchesSearch && matchesArea;
    });
  }, [groups, search, areaFilter]);

  return (
    <div className="container mx-auto px-4 py-8">
      <Seo
        title="Grupos de Estudo Universitários | Vulpy"
        description="Explore grupos de estudo verificados de diversas áreas, siga os que mais combinam com o seu curso e acompanhe seus eventos."
        path="/grupos"
      />
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Explorar Grupos</h1>
        <p className="text-muted-foreground">
          Descubra e siga grupos de estudo da sua área
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome do grupo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={areaFilter} onValueChange={setAreaFilter}>
          <SelectTrigger className="md:w-64">
            <SelectValue placeholder="Filtrar por área" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as áreas</SelectItem>
            {COURSES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon} {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-14 w-14 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-9 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-16">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nenhum grupo encontrado</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((group) => (
            <Card key={group.id} className="hover:shadow-md transition-shadow flex flex-col">
              <CardContent className="p-5 flex flex-col flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <Avatar className="h-14 w-14 border-2 border-primary/20">
                    <AvatarImage src={group.logo_url || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                      {getInitials(group.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{group.name}</h3>
                    <Badge variant="secondary" className="mt-1 text-xs">
                      {getAreaLabel(group.area)}
                    </Badge>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground line-clamp-2 mb-4 min-h-[2.5rem]">
                  {group.description || 'Sem descrição disponível.'}
                </p>

                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {group.events_count} eventos
                  </span>
                  <span className="flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5" />
                    {group.followers_count} seguidores
                  </span>
                </div>

                <Button asChild variant="outline" className="w-full mt-auto">
                  <Link to={`/grupo/${group.id}`}>Ver Perfil</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
