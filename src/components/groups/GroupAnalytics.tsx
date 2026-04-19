import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { BarChart3, Star, MapPin, Monitor, Globe } from 'lucide-react';

interface AnalyticsEvent {
  id: string;
  title: string;
  status: string;
  modality: string;
  workload_hours: number;
  event_date: string;
  registrations_count?: number;
}

interface Props {
  events: AnalyticsEvent[];
  studyGroupId?: string;
}

const truncate = (s: string, n = 15) => (s.length > n ? s.slice(0, n) + '…' : s);

export function GroupAnalytics({ events, studyGroupId }: Props) {
  const [ratingsByEvent, setRatingsByEvent] = useState<Map<string, number>>(new Map());
  const [totalHours, setTotalHours] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (studyGroupId) loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyGroupId, events.length]);

  const loadAnalytics = async () => {
    setLoading(true);
    const eventIds = events.map((e) => e.id);

    if (eventIds.length === 0) {
      setLoading(false);
      return;
    }

    const completedIds = events.filter((e) => e.status === 'completed').map((e) => e.id);

    const [{ data: ratings }, { data: checkins }] = await Promise.all([
      supabase
        .from('event_ratings')
        .select('event_id, rating')
        .in('event_id', eventIds),
      completedIds.length > 0
        ? supabase
            .from('event_registrations')
            .select('event_id')
            .eq('checked_in', true)
            .in('event_id', completedIds)
        : Promise.resolve({ data: [] as { event_id: string }[] }),
    ]);

    // Average ratings per event
    const sums = new Map<string, { sum: number; count: number }>();
    ratings?.forEach((r) => {
      const cur = sums.get(r.event_id) || { sum: 0, count: 0 };
      cur.sum += r.rating;
      cur.count += 1;
      sums.set(r.event_id, cur);
    });
    const avgs = new Map<string, number>();
    sums.forEach((v, k) => avgs.set(k, v.sum / v.count));
    setRatingsByEvent(avgs);

    // Total hours = sum(workload_hours * checkins) for completed events
    const checkinsByEvent = new Map<string, number>();
    checkins?.forEach((c: { event_id: string }) => {
      checkinsByEvent.set(c.event_id, (checkinsByEvent.get(c.event_id) || 0) + 1);
    });
    let hours = 0;
    events
      .filter((e) => e.status === 'completed')
      .forEach((e) => {
        hours += e.workload_hours * (checkinsByEvent.get(e.id) || 0);
      });
    setTotalHours(hours);

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">
            Crie e conclua eventos para ver os analytics
          </p>
        </CardContent>
      </Card>
    );
  }

  // Last 8 events sorted by date desc, then reverse for chronological chart
  const recentEvents = [...events]
    .filter((e) => ['published', 'ongoing', 'completed'].includes(e.status))
    .sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime())
    .slice(0, 8)
    .reverse();

  const registrationsData = recentEvents.map((e) => ({
    name: truncate(e.title),
    fullName: e.title,
    inscritos: e.registrations_count || 0,
  }));

  const ratingsData = events
    .filter((e) => ratingsByEvent.has(e.id))
    .map((e) => ({
      name: truncate(e.title),
      fullName: e.title,
      avaliacao: Number((ratingsByEvent.get(e.id) || 0).toFixed(2)),
    }));

  const modalityCounts = {
    presencial: events.filter((e) => e.modality === 'presencial').length,
    online: events.filter((e) => e.modality === 'online').length,
    hibrido: events.filter((e) => e.modality === 'hibrido').length,
  };

  return (
    <div className="space-y-6">
      {/* Total Hours Card */}
      <Card className="border-border/50">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
            <BarChart3 className="h-7 w-7 text-primary" />
          </div>
          <div>
            <p className="text-3xl font-bold">{totalHours}h</p>
            <p className="text-sm text-muted-foreground">
              Total de horas certificadas (presença confirmada)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Registrations chart */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">Inscrições por evento (últimos 8)</CardTitle>
        </CardHeader>
        <CardContent>
          {registrationsData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Sem dados de inscrições ainda.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={registrationsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullName || ''
                  }
                />
                <Bar dataKey="inscritos" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Ratings chart */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Star className="h-5 w-5 text-success" />
            Avaliação média por evento
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ratingsData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhum evento avaliado ainda.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={ratingsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  domain={[0, 5]}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullName || ''
                  }
                />
                <Bar dataKey="avaliacao" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Modality distribution */}
      <div>
        <h3 className="font-semibold mb-3">Distribuição por modalidade</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-border/50">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <MapPin className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{modalityCounts.presencial}</p>
                <p className="text-xs text-muted-foreground">Presenciais</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center">
                <Monitor className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{modalityCounts.online}</p>
                <p className="text-xs text-muted-foreground">Online</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="p-5 flex items-center gap-3">
              <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center">
                <Globe className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{modalityCounts.hibrido}</p>
                <p className="text-xs text-muted-foreground">Híbridos</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
