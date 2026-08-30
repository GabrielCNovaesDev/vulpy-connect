import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { EventRating } from '@/components/events/EventRating';
import { XPProgressBar } from '@/components/gamification/XPProgressBar';
import { ReferralCard } from '@/components/student/ReferralCard';
import { useUserXP } from '@/hooks/useUserXP';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar, Award, Clock, ArrowRight, ExternalLink, Star, Trophy, Sparkles, Hourglass, X, Flame } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { CurriculumExport } from '@/components/student/CurriculumExport';
import { SeasonalTitlesBadge } from '@/components/student/SeasonalTitlesBadge';
import { MyGroupsList } from '@/components/groups/MyGroupsList';

interface Registration {
  id: string;
  registered_at: string;
  payment_status: string;
  events: {
    id: string;
    title: string;
    event_date: string;
    workload_hours: number;
    status: string;
    cover_image_url: string | null;
    study_groups: {
      name: string;
    };
  };
}

interface Certificate {
  id: string;
  validation_id: string;
  issued_at: string;
  events: {
    id: string;
    title: string;
    workload_hours: number;
    event_date: string;
    study_groups: {
      name: string;
    };
  };
}

interface EventRatingData {
  event_id: string;
  rating: number;
  comment: string | null;
}

interface WaitlistItem {
  id: string;
  position: number;
  created_at: string;
  events: {
    id: string;
    title: string;
    event_date: string;
    workload_hours: number;
    study_groups: { name: string };
  };
}

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const { xp, progress } = useUserXP();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [ratings, setRatings] = useState<Record<string, EventRatingData>>({});
  const [waitlist, setWaitlist] = useState<WaitlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingEventId, setRatingEventId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    // Fetch registrations
    const { data: regData } = await supabase
      .from('event_registrations')
      .select(`
        *,
        events (
          id,
          title,
          event_date,
          workload_hours,
          status,
          cover_image_url,
          study_groups (
            name
          )
        )
      `)
      .eq('user_id', user!.id)
      .order('registered_at', { ascending: false });

    if (regData) {
      setRegistrations(regData as Registration[]);
    }

    // Fetch certificates
    const { data: certData } = await supabase
      .from('certificates')
      .select(`
        *,
        events (
          id,
          title,
          workload_hours,
          event_date,
          study_groups (
            name
          )
        )
      `)
      .eq('user_id', user!.id)
      .order('issued_at', { ascending: false });

    if (certData) {
      setCertificates(certData as Certificate[]);
    }

    // Fetch user ratings
    const { data: ratingsData } = await supabase
      .from('event_ratings')
      .select('event_id, rating, comment')
      .eq('user_id', user!.id);

    if (ratingsData) {
      const ratingsMap: Record<string, EventRatingData> = {};
      ratingsData.forEach((r) => {
        ratingsMap[r.event_id] = r;
      });
      setRatings(ratingsMap);
    }

    // Fetch waitlist entries
    const { data: waitlistData } = await supabase
      .from('event_waitlist')
      .select('id, position, created_at, events(id, title, event_date, workload_hours, study_groups(name))')
      .eq('user_id', user!.id)
      .order('position', { ascending: true });

    if (waitlistData) {
      setWaitlist(waitlistData as any);
    }

    setLoading(false);
  };

  const handleLeaveWaitlist = async (waitlistId: string) => {
    const { error } = await supabase
      .from('event_waitlist')
      .delete()
      .eq('id', waitlistId);

    if (error) {
      toast({
        title: 'Erro ao sair da fila',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setWaitlist((prev) => prev.filter((w) => w.id !== waitlistId));
      toast({ title: 'Você saiu da lista de espera.' });
    }
  };

  const upcomingEvents = registrations.filter(
    (r) => new Date(r.events.event_date) >= new Date() && r.events.status !== 'completed'
  );

  const pastEvents = registrations.filter(
    (r) => new Date(r.events.event_date) < new Date() || r.events.status === 'completed'
  );

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">
            Olá, {profile?.full_name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">
            Acompanhe seus eventos e certificados
          </p>
          {user && <div className="mt-3"><SeasonalTitlesBadge userId={user.id} /></div>}
        </div>
        {user && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to={`/aluno/${user.id}`}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Ver meu portfólio público
              </Link>
            </Button>
            {certificates.length > 0 && profile && (
              <CurriculumExport
                profile={{
                  full_name: profile.full_name,
                  main_course: profile.main_course,
                  bio: (profile as any).bio ?? null,
                  linkedin_url: (profile as any).linkedin_url ?? null,
                  github_url: (profile as any).github_url ?? null,
                }}
                certificates={certificates.map((c) => ({
                  issued_at: c.issued_at,
                  events: c.events
                    ? {
                        title: c.events.title,
                        area: (c.events as any).area ?? '',
                        workload_hours: c.events.workload_hours,
                      }
                    : null,
                }))}
                userXP={{ total_xp: xp.total_xp, level: xp.level }}
                totalHours={certificates.reduce(
                  (acc, c) => acc + (c.events?.workload_hours || 0),
                  0
                )}
              />
            )}
          </div>
        )}
      </div>

      {/* XP Progress */}
      <Card className="mb-6 border-border/50 bg-gradient-to-br from-primary/5 to-success/5">
        <CardContent className="p-6 grid md:grid-cols-[1fr_auto] gap-4 items-center">
          <XPProgressBar
            totalXp={xp.total_xp}
            level={xp.level}
            percent={progress.percent}
            xpToNextLevel={progress.xpToNextLevel}
            xpInLevel={progress.xpInLevel}
            xpNeededForLevel={progress.xpNeededForLevel}
          />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/conquistas">
                <Sparkles className="h-4 w-4 mr-1" /> Conquistas
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/ranking">
                <Trophy className="h-4 w-4 mr-1" /> Ranking
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Referral */}
      <div className="mb-8">
        <ReferralCard />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
              <Calendar className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-3xl font-bold">{upcomingEvents.length}</p>
              <p className="text-sm text-muted-foreground">Eventos próximos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-success/10 rounded-xl flex items-center justify-center">
              <Award className="h-7 w-7 text-success" />
            </div>
            <div>
              <p className="text-3xl font-bold">{certificates.length}</p>
              <p className="text-sm text-muted-foreground">Certificados</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-accent rounded-xl flex items-center justify-center">
              <Clock className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-3xl font-bold">
                {certificates.reduce((acc, cert) => acc + (cert.events?.workload_hours || 0), 0)}h
              </p>
              <p className="text-sm text-muted-foreground">Horas certificadas</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 relative overflow-hidden">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-amber-500/10 rounded-xl flex items-center justify-center shrink-0">
              <Flame className={`h-7 w-7 text-amber-500 ${xp.current_streak > 0 ? 'fill-amber-500' : ''}`} />
            </div>
            <div className="min-w-0">
              {xp.current_streak > 0 ? (
                <>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold">{xp.current_streak}</p>
                    {xp.current_streak >= 4 && (
                      <Badge className="bg-amber-500 text-white border-0 text-[10px] px-1.5 py-0">
                        Em chamas! 🔥
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {xp.current_streak === 1 ? 'semana consecutiva' : 'semanas consecutivas'}
                  </p>
                  {xp.longest_streak > 0 && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Recorde: {xp.longest_streak} {xp.longest_streak === 1 ? 'semana' : 'semanas'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-3xl font-bold">0</p>
                  <p className="text-xs text-muted-foreground leading-tight">
                    Participe de um evento essa semana para começar!
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Waitlist (only events where user is NOT registered) */}
      {(() => {
        const registeredEventIds = new Set(registrations.map((r) => r.events.id));
        const pendingWaitlist = waitlist.filter((w) => !registeredEventIds.has(w.events.id));
        if (pendingWaitlist.length === 0) return null;
        return (
          <Card className="mb-8 border-border/50 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Hourglass className="h-5 w-5 text-primary" />
                Lista de Espera ({pendingWaitlist.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {pendingWaitlist.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card"
                >
                  <Badge variant="outline" className="border-primary/40 text-primary shrink-0">
                    #{w.position}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/evento/${w.events.id}`}
                      className="font-semibold hover:underline truncate block"
                    >
                      {w.events.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {w.events.study_groups.name} •{' '}
                      {format(new Date(w.events.event_date), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleLeaveWaitlist(w.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Sair
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })()}

      {user && (
        <div className="mb-6">
          <MyGroupsList userId={user.id} />
        </div>
      )}

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList className="w-full overflow-x-auto h-auto gap-1 p-1">
          <TabsTrigger value="upcoming">Próximos Eventos ({upcomingEvents.length})</TabsTrigger>
          <TabsTrigger value="past">Histórico ({pastEvents.length})</TabsTrigger>
          <TabsTrigger value="certificates">Certificados ({certificates.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {upcomingEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento próximo</h3>
                <p className="text-muted-foreground mb-4">
                  Explore novos eventos para participar
                </p>
                <Button asChild className="gradient-primary">
                  <Link to="/eventos">Descobrir Eventos</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {upcomingEvents.map((reg) => (
                <Card key={reg.id} className="border-border/50 overflow-hidden">
                  <CardContent className="p-0">
                    <div className="flex">
                      <div className="w-32 h-32 hidden md:block">
                        <img
                          src={reg.events.cover_image_url || 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=200&h=200&fit=crop'}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 p-4 flex flex-col justify-between">
                        <div>
                          <h3 className="font-semibold text-lg mb-1">{reg.events.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">
                            por {reg.events.study_groups.name}
                          </p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {format(new Date(reg.events.event_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {reg.events.workload_hours}h
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-end mt-4">
                          <Button variant="ghost" asChild size="sm">
                            <Link to={`/evento/${reg.events.id}`}>
                              Ver detalhes <ArrowRight className="h-4 w-4 ml-1" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past">
          {pastEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento passado</h3>
                <p className="text-muted-foreground">
                  Seus eventos concluídos aparecerão aqui
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {pastEvents.map((reg) => (
                <Card key={reg.id} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold truncate">{reg.events.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {reg.events.study_groups.name} • {format(new Date(reg.events.event_date), 'dd/MM/yyyy', { locale: ptBR })}
                        </p>
                      </div>
                      <Badge variant={reg.events.status === 'completed' ? 'default' : 'secondary'}>
                        {reg.events.status === 'completed' ? 'Concluído' : 'Encerrado'}
                      </Badge>
                    </div>
                    
                    {reg.events.status === 'completed' && (
                      <div className="border-t pt-3">
                        {ratings[reg.events.id] ? (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="flex">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`h-4 w-4 ${
                                      ratings[reg.events.id].rating >= star
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-muted-foreground'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-sm text-muted-foreground">Sua avaliação</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRatingEventId(reg.events.id)}
                            >
                              Editar
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRatingEventId(reg.events.id)}
                            className="w-full"
                          >
                            <Star className="h-4 w-4 mr-2" />
                            Avaliar evento
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="certificates">
          {certificates.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum certificado ainda</h3>
                <p className="text-muted-foreground">
                  Complete eventos para receber seus certificados
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {certificates.map((cert) => (
                <Card key={cert.id} className="border-border/50 overflow-hidden group hover:shadow-lg transition-shadow">
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-success/10 pb-3">
                    <div className="flex items-start justify-between">
                      <Award className="h-8 w-8 text-success" />
                      <Badge className="bg-success text-success-foreground">
                        {cert.events.workload_hours}h
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <h3 className="font-semibold mb-1">{cert.events.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      {cert.events.study_groups.name}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-mono">
                        ID: {cert.validation_id}
                      </span>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/certificado/${cert.id}`}>
                          Visualizar <ExternalLink className="h-4 w-4 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Rating Modal */}
      {ratingEventId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-400" />
                Avaliar Evento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EventRating
                eventId={ratingEventId}
                userId={user!.id}
                existingRating={ratings[ratingEventId]}
                onRated={() => {
                  setRatingEventId(null);
                  fetchData();
                }}
              />
              <Button
                variant="ghost"
                className="w-full mt-4"
                onClick={() => setRatingEventId(null)}
              >
                Cancelar
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
