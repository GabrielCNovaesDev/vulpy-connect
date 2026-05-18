import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, Users, Download, Mail, CheckCircle2 } from 'lucide-react';
import { QRCodeGenerator } from '@/components/events/QRCodeGenerator';

interface Registration {
  id: string;
  registered_at: string;
  payment_status: string;
  checked_in: boolean;
  checked_in_at: string | null;
  profiles: {
    full_name: string;
    email: string;
  };
}

interface Event {
  id: string;
  title: string;
  event_date: string;
  status: string;
}

export default function EventSubscribers() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (eventId) {
      fetchData();
    }
  }, [eventId]);

  const fetchData = async () => {
    const { data: eventData } = await supabase
      .from('events')
      .select('id, title, event_date, status')
      .eq('id', eventId)
      .single();

    if (eventData) {
      setEvent(eventData);
    }

    const { data: regData } = await supabase
      .from('event_registrations')
      .select(`*, profiles (full_name, email)`)
      .eq('event_id', eventId)
      .order('registered_at', { ascending: false });

    if (regData) {
      setRegistrations(regData as Registration[]);
    }

    setLoading(false);
  };

  const sanitizeCSVField = (field: string | null | undefined): string => {
    if (!field) return '';
    if (/^[=+\-@\t\r]/.test(field)) {
      return "'" + field.replace(/'/g, "''");
    }
    if (field.includes(',') || field.includes('"') || field.includes('\n')) {
      return '"' + field.replace(/"/g, '""') + '"';
    }
    return field;
  };

  const exportToCSV = () => {
    const headers = ['Nome', 'Email', 'Data de Inscrição', 'Status Pagamento', 'Check-in', 'Data Check-in'];
    const rows = registrations.map((reg) => [
      sanitizeCSVField(reg.profiles.full_name),
      sanitizeCSVField(reg.profiles.email),
      format(new Date(reg.registered_at), 'dd/MM/yyyy HH:mm'),
      reg.payment_status,
      reg.checked_in ? 'Sim' : 'Não',
      reg.checked_in_at ? format(new Date(reg.checked_in_at), 'dd/MM/yyyy HH:mm') : '',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'inscritos-' + (sanitizeCSVField(event?.title) || 'evento') + '.csv';
    link.click();
  };

  const checkedInCount = registrations.filter((r) => r.checked_in).length;

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-64 mb-6" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Evento não encontrado</h1>
        <Button onClick={() => navigate('/grupo/dashboard')}>Voltar ao Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Button variant="ghost" className="mb-6" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Voltar
      </Button>

      <Card className="border-border/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-display">{event.title}</CardTitle>
            <p className="text-muted-foreground mt-1">
              {format(new Date(event.event_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {registrations.length} inscritos
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {checkedInCount} check-ins
            </Badge>
            <QRCodeGenerator eventId={event.id} eventTitle={event.title} />
            <Button variant="outline" onClick={exportToCSV}>
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {registrations.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum inscrito ainda</h3>
              <p className="text-muted-foreground">Os participantes aparecerão aqui após se inscreverem</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Data de Inscrição</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Check-in</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell className="font-medium">{reg.profiles.full_name}</TableCell>
                    <TableCell>
                      <a href={'mailto:' + reg.profiles.email} className="flex items-center gap-1 text-primary hover:underline">
                        <Mail className="h-4 w-4" />
                        {reg.profiles.email}
                      </a>
                    </TableCell>
                    <TableCell>{format(new Date(reg.registered_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</TableCell>
                    <TableCell>
                      <Badge
                        variant={reg.payment_status === 'pending' ? 'secondary' : 'default'}
                        className={reg.payment_status === 'pending' ? '' : 'bg-success text-success-foreground'}
                      >
                        {reg.payment_status === 'free'
                          ? 'Gratuito'
                          : reg.payment_status === 'paid'
                          ? 'Pago'
                          : reg.payment_status === 'comp'
                          ? 'Cortesia'
                          : 'Pendente'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {reg.checked_in ? (
                        <Badge className="bg-success text-success-foreground">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          {reg.checked_in_at ? format(new Date(reg.checked_in_at), 'HH:mm') : 'Sim'}
                        </Badge>
                      ) : (
                        <Badge variant="outline">Pendente</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
