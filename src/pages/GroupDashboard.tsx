import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus, Calendar, Users, Award, Eye, CheckCircle, Settings, BarChart3, Hourglass, BookTemplate, UsersRound, MessageSquare, Lock, Trophy } from 'lucide-react';
import { GroupAnalytics } from '@/components/groups/GroupAnalytics';
import { WaitlistDialog } from '@/components/events/WaitlistDialog';
import { TemplatesTab } from '@/components/groups/TemplatesTab';
import { TeamTab } from '@/components/groups/TeamTab';
import { GroupAchievementsTab } from '@/components/groups/GroupAchievementsTab';

interface Event {
  id: string;
  title: string;
  event_date: string;
  status: string;
  price: number;
  workload_hours: number;
  modality: string;
  max_participants: number | null;
  cover_image_url: string | null;
  visibility?: 'public' | 'internal';
  registrations_count?: number;
  waitlist_count?: number;
}

export default function GroupDashboard() {
  const { user, studyGroup, isGroupOwner } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [waitlistDialogEvent, setWaitlistDialogEvent] = useState<Event | null>(null);

  useEffect(() => {
    if (studyGroup) {
      fetchEvents();
    }
  }, [studyGroup]);

  const fetchEvents = async () => {
    if (!studyGroup) return;

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('study_group_id', studyGroup.id)
      .order('event_date', { ascending: false });

    if (!error && data) {
      // Get registration & waitlist counts
      const eventsWithCounts = await Promise.all(
        data.map(async (event) => {
          const [{ count: regCount }, { count: wlCount }] = await Promise.all([
            supabase
              .from('event_registrations')
              .select('*', { count: 'exact', head: true })
              .eq('event_id', event.id),
            supabase
              .from('event_waitlist')
              .select('*', { count: 'exact', head: true })
              .eq('event_id', event.id),
          ]);
          return {
            ...event,
            registrations_count: regCount || 0,
            waitlist_count: wlCount || 0,
          };
        })
      );
      setEvents(eventsWithCounts);
    }
    setLoading(false);
  };

  const handleCompleteEvent = async () => {
    if (!selectedEvent || !user) return;

    setProcessing(true);

    // Update event status
    const { error: updateError } = await supabase
      .from('events')
      .update({ status: 'completed' })
      .eq('id', selectedEvent.id);

    if (updateError) {
      toast({
        title: 'Erro',
        description: 'Não foi possível encerrar o evento.',
        variant: 'destructive',
      });
      setProcessing(false);
      return;
    }

    // Get all registrations for this event
    const { data: registrations } = await supabase
      .from('event_registrations')
      .select('user_id')
      .eq('event_id', selectedEvent.id);

    if (registrations && registrations.length > 0) {
      // Create certificates for all participants
      const certificates = registrations.map((reg) => ({
        event_id: selectedEvent.id,
        user_id: reg.user_id,
      }));

      const { data: insertedCerts } = await supabase
        .from('certificates')
        .insert(certificates)
        .select('id, user_id');

      // Send "certificate ready" email to each participant
      if (insertedCerts && insertedCerts.length > 0) {
        const { data: profiles } = await (supabase as any).rpc(
          'get_event_participant_contacts',
          { p_event_id: selectedEvent.id },
        );

        const profileMap = new Map(
          ((profiles as Array<{ id: string; full_name: string; email: string }> | null) ?? []).map((p) => [p.id, p]),
        );

        await Promise.allSettled(
          insertedCerts.map((cert) => {
            const profile = profileMap.get(cert.user_id);
            if (!profile?.email) return Promise.resolve();
            return supabase.functions.invoke('send-transactional-email', {
              body: {
                templateName: 'certificate-ready',
                recipientEmail: profile.email,
                idempotencyKey: `cert-ready-${cert.id}`,
                templateData: {
                  userName: profile.full_name,
                  eventTitle: selectedEvent.title,
                  workloadHours: selectedEvent.workload_hours,
                  certificateUrl: `${window.location.origin}/certificado/${cert.id}`,
                },
              },
            });
          }),
        );
      }
    }

    toast({
      title: 'Evento encerrado!',
      description: `${registrations?.length || 0} certificados foram gerados.`,
    });

    setShowCompleteModal(false);
    setSelectedEvent(null);
    setProcessing(false);
    fetchEvents();
  };

  const publicEvents = events.filter((e) => (e.visibility ?? 'public') === 'public');
  const internalEvents = events.filter((e) => e.visibility === 'internal');
  const activeEvents = publicEvents.filter((e) => ['published', 'ongoing'].includes(e.status));
  const draftEvents = publicEvents.filter((e) => e.status === 'draft');
  const completedEvents = publicEvents.filter((e) => e.status === 'completed');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Rascunho</Badge>;
      case 'published':
        return <Badge className="bg-blue-500 text-white">Publicado</Badge>;
      case 'ongoing':
        return <Badge className="bg-amber-500 text-white">Em andamento</Badge>;
      case 'completed':
        return <Badge className="bg-success text-success-foreground">Concluído</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-64 mb-6" />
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">
            {studyGroup?.name}
          </h1>
          <p className="text-muted-foreground">
            Gerencie seus eventos e certificados
          </p>
        </div>
        <Button asChild className="gradient-primary">
          <Link to="/grupo/criar-evento">
            <Plus className="h-5 w-5 mr-2" />
            Criar Evento
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
              <Calendar className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-3xl font-bold">{activeEvents.length}</p>
              <p className="text-sm text-muted-foreground">Eventos ativos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-success/10 rounded-xl flex items-center justify-center">
              <Users className="h-7 w-7 text-success" />
            </div>
            <div>
              <p className="text-3xl font-bold">
                {events.reduce((acc, e) => acc + (e.registrations_count || 0), 0)}
              </p>
              <p className="text-sm text-muted-foreground">Total de inscrições</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-accent rounded-xl flex items-center justify-center">
              <Award className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="text-3xl font-bold">{completedEvents.length}</p>
              <p className="text-sm text-muted-foreground">Eventos concluídos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="w-full overflow-x-auto flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="active">Ativos ({activeEvents.length})</TabsTrigger>
          <TabsTrigger value="draft">Rascunhos ({draftEvents.length})</TabsTrigger>
          <TabsTrigger value="completed">Concluídos ({completedEvents.length})</TabsTrigger>
          <TabsTrigger value="internal">
            <Lock className="h-4 w-4 mr-1.5" />
            Internos ({internalEvents.length})
          </TabsTrigger>
          <TabsTrigger value="achievements">
            <Trophy className="h-4 w-4 mr-1.5" />
            Conquistas
          </TabsTrigger>
          <TabsTrigger value="templates">
            <BookTemplate className="h-4 w-4 mr-1.5" />
            Templates
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="h-4 w-4 mr-1.5" />
            Analytics
          </TabsTrigger>
          {isGroupOwner && (
            <TabsTrigger value="team">
              <UsersRound className="h-4 w-4 mr-1.5" />
              Equipe
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="active">
          {activeEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento ativo</h3>
                <p className="text-muted-foreground mb-4">
                  Crie seu primeiro evento para começar
                </p>
                <Button asChild className="gradient-primary">
                  <Link to="/grupo/criar-evento">Criar Evento</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {activeEvents.map((event) => (
                <Card key={event.id} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <h3 className="font-semibold text-lg">{event.title}</h3>
                          {getStatusBadge(event.status)}
                          {event.max_participants &&
                            (event.registrations_count || 0) >= event.max_participants && (
                              <Badge variant="outline" className="border-primary/40 text-primary">
                                <Hourglass className="h-3 w-3 mr-1" />
                                Lotado — {event.waitlist_count || 0} na fila
                              </Badge>
                            )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(event.event_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {event.registrations_count}
                            {event.max_participants ? ` / ${event.max_participants}` : ''} inscritos
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/grupo/evento/${event.id}/inscritos`}>
                            <Eye className="h-4 w-4 mr-1" />
                            Ver Inscritos
                          </Link>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/evento/${event.id}#chat`}>
                            <MessageSquare className="h-4 w-4 mr-1" />
                            Chat
                          </Link>
                        </Button>
                        {(event.waitlist_count || 0) > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setWaitlistDialogEvent(event)}
                          >
                            <Hourglass className="h-4 w-4 mr-1" />
                            Ver Fila ({event.waitlist_count})
                          </Button>
                        )}
                        <Button
                          size="sm"
                          className="bg-success hover:bg-success/90"
                          onClick={() => {
                            setSelectedEvent(event);
                            setShowCompleteModal(true);
                          }}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Concluir
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="draft">
          {draftEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum rascunho</h3>
                <p className="text-muted-foreground">
                  Eventos não publicados aparecerão aqui
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {draftEvents.map((event) => (
                <Card key={event.id} className="border-border/50">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold">{event.title}</h3>
                        {getStatusBadge(event.status)}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(event.event_date), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/grupo/editar-evento/${event.id}`}>Editar</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento concluído</h3>
                <p className="text-muted-foreground">
                  Eventos finalizados aparecerão aqui
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {completedEvents.map((event) => (
                <Card key={event.id} className="border-border/50">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold">{event.title}</h3>
                        {getStatusBadge(event.status)}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {event.registrations_count} participantes • {event.workload_hours}h
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/grupo/evento/${event.id}/inscritos`}>
                        <Eye className="h-4 w-4 mr-1" />
                        Ver Certificados
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="internal">
          <Card className="border-border/50 mb-4">
            <CardContent className="p-4 flex items-start gap-3">
              <Lock className="h-5 w-5 text-primary mt-0.5" />
              <div className="text-sm">
                <p className="font-medium">Eventos internos (reuniões do grupo)</p>
                <p className="text-muted-foreground">
                  Só a equipe vê. Membros já entram inscritos automaticamente. Não notifica seguidores nem aparece em /eventos.
                </p>
              </div>
            </CardContent>
          </Card>
          {internalEvents.length === 0 ? (
            <Card className="border-border/50">
              <CardContent className="py-12 text-center">
                <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum evento interno</h3>
                <p className="text-muted-foreground mb-4">
                  Crie reuniões privadas do grupo a partir de "Criar Evento" marcando a opção <strong>Interno</strong>.
                </p>
                <Button asChild className="gradient-primary">
                  <Link to="/grupo/criar-evento">Criar Evento</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {internalEvents.map((event) => (
                <Card key={event.id} className="border-border/50">
                  <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold">{event.title}</h3>
                        {getStatusBadge(event.status)}
                        <Badge variant="outline" className="border-primary/40">
                          <Lock className="h-3 w-3 mr-1" />
                          Interno
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(event.event_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        {' '}• {event.registrations_count} inscritos
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/grupo/editar-evento/${event.id}`}>Editar</Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/evento/${event.id}`}>Abrir</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="achievements">
          <GroupAchievementsTab studyGroupId={studyGroup?.id} />
        </TabsContent>

        <TabsContent value="templates">
          <TemplatesTab studyGroupId={studyGroup?.id} />
        </TabsContent>

        <TabsContent value="analytics">
          <GroupAnalytics events={events} studyGroupId={studyGroup?.id} />
        </TabsContent>

        {isGroupOwner && studyGroup && (
          <TabsContent value="team">
            <TeamTab groupId={studyGroup.id} />
          </TabsContent>
        )}
      </Tabs>

      {/* Complete Event Modal */}
      <Dialog open={showCompleteModal} onOpenChange={setShowCompleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              Concluir Evento
            </DialogTitle>
            <DialogDescription>
              Ao concluir o evento, certificados serão gerados automaticamente para todos os participantes inscritos.
            </DialogDescription>
          </DialogHeader>

          {selectedEvent && (
            <div className="py-4">
              <div className="bg-muted rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Evento</span>
                  <span className="font-medium">{selectedEvent.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Inscritos</span>
                  <span className="font-medium">{selectedEvent.registrations_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Carga horária</span>
                  <span className="font-medium">{selectedEvent.workload_hours}h</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompleteModal(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-success hover:bg-success/90"
              onClick={handleCompleteEvent}
              disabled={processing}
            >
              {processing ? 'Processando...' : 'Concluir e Gerar Certificados'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <WaitlistDialog
        open={!!waitlistDialogEvent}
        onOpenChange={(open) => !open && setWaitlistDialogEvent(null)}
        eventId={waitlistDialogEvent?.id || null}
        eventTitle={waitlistDialogEvent?.title}
      />
    </div>
  );
}
