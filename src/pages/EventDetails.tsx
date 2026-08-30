import { Seo } from '@/components/seo/Seo';
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Users,
  DollarSign,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Share2,
  Hourglass,
  CalendarPlus,
  Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LinkedInShareButton } from '@/components/social/LinkedInShareButton';
import { SubcategoryBadges } from '@/components/events/SubcategoryBadges';
import { createPaymentPreference } from '@/integrations/mercadopago/client';
import { MercadoPagoCheckout } from '@/integrations/mercadopago/MercadoPagoCheckout';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { generateGoogleCalendarUrl, downloadICSFile } from '@/lib/calendar';

import { EventComments } from '@/components/events/EventComments';
import { EventChat } from '@/components/events/EventChat';

interface Event {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  area: string;
  tags: string[];
  modality: string;
  event_date: string;
  location: string | null;
  transmission_link: string | null;
  workload_hours: number;
  price: number;
  max_participants: number | null;
  status: string;
  faq?: { question: string; answer: string }[] | null;
  study_groups: {
    id: string;
    name: string;
    logo_url: string | null;
    description: string | null;
  };
}

export default function EventDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registrationCount, setRegistrationCount] = useState(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [preferenceId, setPreferenceId] = useState<string | null>(null);
  const [loadingPreference, setLoadingPreference] = useState(false);

  useEffect(() => {
    if (id) {
      fetchEvent();
      checkRegistration();
      checkWaitlist();
    }
  }, [id, user]);

  const fetchEvent = async () => {
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        study_groups (
          id,
          name,
          logo_url,
          description
        )
      `)
      .eq('id', id)
      .single();

    if (!error && data) {
      setEvent(data as unknown as Event);
      
      // Get registration count
      const { count } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', id);
      
      setRegistrationCount(count || 0);
    }
    setLoading(false);
  };

  const checkRegistration = async () => {
    if (!user || !id) return;

    const { data } = await supabase
      .from('event_registrations')
      .select('id')
      .eq('event_id', id)
      .eq('user_id', user.id)
      .single();

    setIsRegistered(!!data);
  };

  const checkWaitlist = async () => {
    if (!id) return;

    // Count total in waitlist for this event
    const { count } = await supabase
      .from('event_waitlist')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', id);
    setWaitlistCount(count || 0);

    // Get user's own position if logged in
    if (user) {
      const { data } = await supabase
        .from('event_waitlist')
        .select('position')
        .eq('event_id', id)
        .eq('user_id', user.id)
        .maybeSingle();
      setWaitlistPosition(data?.position ?? null);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!id) return;

    setProcessing(true);

    // Get current count to compute next position
    const { count } = await supabase
      .from('event_waitlist')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', id);

    const nextPosition = (count || 0) + 1;

    const { error } = await supabase
      .from('event_waitlist')
      .insert({
        event_id: id,
        user_id: user.id,
        position: nextPosition,
      });

    setProcessing(false);

    if (error) {
      toast({
        title: 'Não foi possível entrar na fila',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setWaitlistPosition(nextPosition);
      setWaitlistCount(nextPosition);
      toast({
        title: 'Você entrou na lista de espera!',
        description: `Posição #${nextPosition}. Avisaremos se uma vaga abrir.`,
      });
    }
  };

  const handleRegister = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (!event) return;

    const isFree = Number(event.price) === 0;

    if (!isFree) {
      setShowPaymentModal(true);
      setLoadingPreference(true);
      setPreferenceId(null);
      try {
        const pref = await createPaymentPreference(event.id);
        setPreferenceId(pref.preferenceId);
      } catch (err: any) {
        toast({
          title: 'Erro ao iniciar pagamento',
          description: err.message || 'Tente novamente.',
          variant: 'destructive',
        });
        setShowPaymentModal(false);
      } finally {
        setLoadingPreference(false);
      }
      return;
    }

    await processRegistration();
  };

  const processRegistration = async () => {
    if (!user || !event) return;

    setProcessing(true);

    // Use atomic RPC function that prevents race conditions and enforces max_participants
    const { data, error } = await supabase.rpc('register_for_event', {
      p_event_id: event.id,
      p_user_id: user.id,
      p_payment_status: Number(event.price) === 0 ? 'free' : 'paid',
    });

    setProcessing(false);
    setShowPaymentModal(false);

    if (error) {
      toast({
        title: 'Erro na inscrição',
        description: 'Não foi possível realizar sua inscrição. Tente novamente.',
        variant: 'destructive',
      });
    } else if (!data) {
      // Registration failed because event is full
      toast({
        title: 'Evento lotado',
        description: 'Todas as vagas foram preenchidas.',
        variant: 'destructive',
      });
    } else {
      setIsRegistered(true);
      setRegistrationCount((prev) => prev + 1);
      toast({
        title: 'Inscrição confirmada!',
        description: 'Você está inscrito neste evento.',
      });

      // Fire-and-forget: send registration confirmation email
      supabase.functions
        .invoke('send-registration-email', { body: { eventId: event.id } })
        .catch((err) => console.error('Failed to send registration email', err));
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-64 w-full rounded-xl mb-6" />
        <Skeleton className="h-8 w-1/2 mb-4" />
        <Skeleton className="h-4 w-3/4 mb-2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Evento não encontrado</h1>
        <Button onClick={() => navigate('/eventos')}>Ver todos os eventos</Button>
      </div>
    );
  }

  const isFree = Number(event.price) === 0;
  const eventDate = new Date(event.event_date);
  const isPast = eventDate < new Date();

  const plainDescription = (event.description || `Evento acadêmico promovido por ${event.study_groups?.name ?? 'um grupo de estudo'} na Vulpy.`)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 155);

  const eventSchema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.event_date,
    eventAttendanceMode:
      event.modality === 'online'
        ? 'https://schema.org/OnlineEventAttendanceMode'
        : event.modality === 'hibrido'
          ? 'https://schema.org/MixedEventAttendanceMode'
          : 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    description: plainDescription,
    ...(event.cover_image_url ? { image: [event.cover_image_url] } : {}),
    location:
      event.modality === 'online'
        ? { '@type': 'VirtualLocation', url: `https://vulpyacademy.com/evento/${event.id}` }
        : { '@type': 'Place', name: event.location || 'A definir', address: event.location || 'A definir' },
    ...(event.study_groups?.name
      ? { organizer: { '@type': 'Organization', name: event.study_groups.name } }
      : {}),
    offers: {
      '@type': 'Offer',
      price: Number(event.price).toFixed(2),
      priceCurrency: 'BRL',
      availability: isPast ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      url: `https://vulpyacademy.com/evento/${event.id}`,
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={`${event.title} | Vulpy`}
        description={plainDescription}
        path={`/evento/${event.id}`}
        image={event.cover_image_url}
        type="article"
        jsonLd={eventSchema}
      />
      {/* Hero */}

      <div className="relative h-64 md:h-80">
        <img
          src={event.cover_image_url || 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1200&h=400&fit=crop'}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 left-4 bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <div className="absolute bottom-6 left-0 right-0 container mx-auto px-4">
          <div className="flex gap-2 mb-3">
            <Badge className="bg-primary text-primary-foreground">{event.area}</Badge>
            <Badge
              className={cn(
                event.modality === 'online'
                  ? 'bg-blue-500/90 text-white'
                  : 'bg-orange-500/90 text-white'
              )}
            >
              {event.modality === 'online' ? 'Online' : event.modality === 'presencial' ? 'Presencial' : 'Híbrido'}
            </Badge>
            {event.status === 'completed' && (
              <Badge className="bg-muted text-muted-foreground">Encerrado</Badge>
            )}
          </div>
          <h1 className="text-2xl md:text-4xl font-display font-bold text-white">{event.title}</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-xl font-semibold mb-4">Sobre o evento</h2>
              <p className="text-muted-foreground leading-relaxed">
                {event.description || 'Descrição não disponível.'}
              </p>
              {event.tags && event.tags.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Subcategorias</h3>
                  <SubcategoryBadges 
                    subcategories={event.tags} 
                    maxVisible={8} 
                    size="md"
                  />
                </div>
              )}
            </section>

            {Array.isArray(event.faq) && event.faq.length > 0 && (
              <section>
                <h2 className="text-xl font-semibold mb-4">Perguntas frequentes</h2>
                <Accordion type="single" collapsible className="w-full">
                  {event.faq.map((item, index) => (
                    <AccordionItem key={index} value={`faq-${index}`}>
                      <AccordionTrigger className="text-left">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground whitespace-pre-line">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            )}

            <section>
              <h2 className="text-xl font-semibold mb-4">Organizado por</h2>
              <Link to={`/grupo/${event.study_groups.id}`}>
                <Card className="border-border/50 hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
                      <Users className="h-7 w-7 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{event.study_groups.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {event.study_groups.description || 'Grupo de estudos universitário'}
                      </p>
                    </div>
                    <ArrowLeft className="h-5 w-5 text-muted-foreground rotate-180" />
                  </CardContent>
                </Card>
              </Link>
            </section>

            {(event.status === 'published' ||
              event.status === 'ongoing' ||
              event.status === 'completed') && (
              <>
                <EventComments eventId={event.id} eventStatus={event.status} />
                <EventChat eventId={event.id} isRegistered={isRegistered} />
              </>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="border-border/50 lg:sticky lg:top-24">
              <CardContent className="p-6 space-y-6">
                <div className="text-center pb-4 border-b border-border">
                  <span className={cn(
                    'text-3xl font-bold',
                    isFree ? 'text-success' : 'text-foreground'
                  )}>
                    {isFree ? 'Gratuito' : `R$ ${Number(event.price).toFixed(2)}`}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{format(eventDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
                      <p className="text-sm text-muted-foreground">{format(eventDate, 'HH:mm', { locale: ptBR })}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{event.workload_hours} horas</p>
                      <p className="text-sm text-muted-foreground">Carga horária</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      {event.modality === 'online' ? (
                        <Video className="h-5 w-5 text-primary" />
                      ) : (
                        <MapPin className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">
                        {event.modality === 'online' ? 'Online' : event.location || 'A definir'}
                      </p>
                      <p className="text-sm text-muted-foreground">Local</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{registrationCount} inscritos</p>
                      <p className="text-sm text-muted-foreground">
                        {event.max_participants ? `Máx. ${event.max_participants}` : 'Sem limite'}
                      </p>
                    </div>
                  </div>
                </div>

                {profile?.user_type === 'student' && (
                  <>
                    {isRegistered ? (
                      <div className="space-y-3">
                        <Button className="w-full h-12 bg-success hover:bg-success/90" disabled>
                          <CheckCircle2 className="h-5 w-5 mr-2" />
                          Inscrito
                        </Button>
                        <LinkedInShareButton
                          url={window.location.href}
                          className="w-full"
                          variant="outline"
                        >
                          Compartilhar participação
                        </LinkedInShareButton>
                      </div>
                    ) : isPast || event.status === 'completed' ? (
                      <Button className="w-full h-12" disabled>
                        Evento encerrado
                      </Button>
                    ) : event.max_participants && registrationCount >= event.max_participants ? (
                      <div className="space-y-2">
                        {waitlistPosition ? (
                          <>
                            <Badge className="w-full justify-center py-2 bg-primary/10 text-primary border-primary/20" variant="outline">
                              <Hourglass className="h-4 w-4 mr-2" />
                              Você está na fila — posição #{waitlistPosition}
                            </Badge>
                            <p className="text-xs text-muted-foreground text-center">
                              Avisaremos por notificação se uma vaga abrir.
                            </p>
                          </>
                        ) : (
                          <Button
                            className="w-full h-12"
                            variant="outline"
                            onClick={handleJoinWaitlist}
                            disabled={processing}
                          >
                            <Hourglass className="h-5 w-5 mr-2" />
                            {processing ? 'Entrando...' : 'Entrar na Lista de Espera'}
                          </Button>
                        )}
                        <p className="text-xs text-muted-foreground text-center">
                          {waitlistCount} {waitlistCount === 1 ? 'pessoa' : 'pessoas'} na fila de espera
                        </p>
                      </div>
                    ) : (
                      <Button
                        className="w-full h-12 gradient-primary font-semibold"
                        onClick={handleRegister}
                        disabled={processing}
                      >
                        {processing ? 'Processando...' : isFree ? 'Inscrever-se' : 'Inscrever-se e Pagar'}
                      </Button>
                    )}
                  </>
                )}

                {!user && (
                  <Button
                    className="w-full h-12 gradient-primary font-semibold"
                    onClick={() => navigate('/auth')}
                  >
                    Fazer login para se inscrever
                  </Button>
                )}

                {(event.status === 'published' || event.status === 'ongoing') && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="w-full">
                        <CalendarPlus className="h-4 w-4 mr-2" />
                        Adicionar ao calendário
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                      <DropdownMenuItem
                        onClick={() =>
                          window.open(
                            generateGoogleCalendarUrl({
                              title: event.title,
                              description: event.description,
                              location: event.location,
                              transmission_link: event.transmission_link,
                              event_date: event.event_date,
                              workload_hours: event.workload_hours,
                            }),
                            '_blank',
                            'noopener,noreferrer'
                          )
                        }
                      >
                        <Calendar className="h-4 w-4 mr-2" />
                        Adicionar ao Google Calendar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          downloadICSFile({
                            id: event.id,
                            title: event.title,
                            description: event.description,
                            location: event.location,
                            transmission_link: event.transmission_link,
                            event_date: event.event_date,
                            workload_hours: event.workload_hours,
                          })
                        }
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Baixar .ics (Apple/Outlook)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Pagamento
            </DialogTitle>
            <DialogDescription>
              Finalize o pagamento para confirmar sua inscrição no evento.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="bg-muted rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Evento</span>
                <span className="font-medium">{event.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor</span>
                <span className="font-bold text-lg">R$ {Number(event.price).toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-4">
              {loadingPreference ? (
                <div className="flex items-center justify-center py-6">
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : preferenceId ? (
                <MercadoPagoCheckout preferenceId={preferenceId} />
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPaymentModal(false)}>
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
