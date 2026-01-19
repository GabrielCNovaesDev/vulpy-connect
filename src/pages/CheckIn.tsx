import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, XCircle, Calendar, Clock, LogIn } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Event {
  id: string;
  title: string;
  event_date: string;
  location: string | null;
  study_groups: {
    name: string;
  };
}

export default function CheckIn() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkInStatus, setCheckInStatus] = useState<'pending' | 'success' | 'error' | 'not_registered'>('pending');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (eventId) {
      fetchEvent();
    }
  }, [eventId]);

  useEffect(() => {
    if (event && user) {
      checkRegistration();
    }
  }, [event, user]);

  const fetchEvent = async () => {
    const { data, error } = await supabase
      .from('events')
      .select(`
        id,
        title,
        event_date,
        location,
        study_groups (
          name
        )
      `)
      .eq('id', eventId)
      .single();

    if (error || !data) {
      setCheckInStatus('error');
    } else {
      setEvent(data as Event);
    }
    setLoading(false);
  };

  const checkRegistration = async () => {
    if (!user || !eventId) return;

    const { data } = await supabase
      .from('event_registrations')
      .select('id, checked_in')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .single();

    if (!data) {
      setCheckInStatus('not_registered');
    } else if (data.checked_in) {
      setCheckInStatus('success');
    }
  };

  const performCheckIn = async () => {
    if (!user || !eventId) return;

    setProcessing(true);

    const { data, error } = await supabase.rpc('perform_checkin', {
      p_event_id: eventId,
      p_user_id: user.id,
    });

    setProcessing(false);

    if (error || !data) {
      toast({
        title: 'Erro no check-in',
        description: 'Não foi possível realizar o check-in. Verifique se você está inscrito.',
        variant: 'destructive',
      });
      setCheckInStatus('error');
    } else {
      setCheckInStatus('success');
      toast({
        title: 'Check-in realizado!',
        description: 'Sua presença foi confirmada com sucesso.',
      });
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-md">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48 mx-auto" />
            <Skeleton className="h-4 w-32 mx-auto mt-2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-md">
        <Card className="border-destructive/50">
          <CardContent className="pt-6 text-center">
            <XCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Evento não encontrado</h2>
            <p className="text-muted-foreground mb-4">
              O evento que você está tentando acessar não existe ou foi removido.
            </p>
            <Button onClick={() => navigate('/eventos')}>Ver eventos</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <LogIn className="h-8 w-8 text-primary" />
            </div>
            <CardTitle>Faça login para continuar</CardTitle>
            <CardDescription>
              Você precisa estar logado para fazer check-in no evento
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted rounded-lg p-4">
              <h3 className="font-semibold">{event.title}</h3>
              <p className="text-sm text-muted-foreground">{event.study_groups.name}</p>
            </div>
            <Button className="w-full" onClick={() => navigate('/auth')}>
              Fazer login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-md">
      <Card>
        <CardHeader className="text-center">
          {checkInStatus === 'success' ? (
            <>
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-10 w-10 text-success" />
              </div>
              <CardTitle className="text-success">Check-in Confirmado!</CardTitle>
              <CardDescription>
                Sua presença foi registrada com sucesso
              </CardDescription>
            </>
          ) : checkInStatus === 'not_registered' ? (
            <>
              <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="h-10 w-10 text-destructive" />
              </div>
              <CardTitle className="text-destructive">Não inscrito</CardTitle>
              <CardDescription>
                Você não está inscrito neste evento
              </CardDescription>
            </>
          ) : (
            <>
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="h-10 w-10 text-primary" />
              </div>
              <CardTitle>Check-in do Evento</CardTitle>
              <CardDescription>
                Confirme sua presença no evento
              </CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted rounded-lg p-4 space-y-3">
            <h3 className="font-semibold text-lg">{event.title}</h3>
            <p className="text-sm text-muted-foreground">{event.study_groups.name}</p>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>
                {format(new Date(event.event_date), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
              </span>
            </div>
            {event.location && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{event.location}</span>
              </div>
            )}
          </div>

          {checkInStatus === 'pending' && (
            <Button
              className="w-full gradient-primary"
              size="lg"
              onClick={performCheckIn}
              disabled={processing}
            >
              {processing ? 'Realizando check-in...' : 'Confirmar Presença'}
            </Button>
          )}

          {checkInStatus === 'not_registered' && (
            <Button
              className="w-full"
              onClick={() => navigate(`/evento/${eventId}`)}
            >
              Ver detalhes e se inscrever
            </Button>
          )}

          {checkInStatus === 'success' && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate('/dashboard')}
            >
              Ir para o Dashboard
            </Button>
          )}

          <p className="text-xs text-center text-muted-foreground">
            {profile?.full_name} • {profile?.email}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
