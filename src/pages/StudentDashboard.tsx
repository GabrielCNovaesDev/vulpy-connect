import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar, Award, Clock, ArrowRight, ExternalLink } from 'lucide-react';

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

export default function StudentDashboard() {
  const { user, profile } = useAuth();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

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

    setLoading(false);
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
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold mb-2">
          Olá, {profile?.full_name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-muted-foreground">
          Acompanhe seus eventos e certificados
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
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
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{reg.events.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {reg.events.study_groups.name} • {format(new Date(reg.events.event_date), 'dd/MM/yyyy', { locale: ptBR })}
                      </p>
                    </div>
                    <Badge variant={reg.events.status === 'completed' ? 'default' : 'secondary'}>
                      {reg.events.status === 'completed' ? 'Concluído' : 'Encerrado'}
                    </Badge>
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
    </div>
  );
}
