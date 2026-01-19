import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/ui/Logo';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, Download, Share2, CheckCircle } from 'lucide-react';
import { LinkedInShareButton } from '@/components/social/LinkedInShareButton';

interface CertificateData {
  id: string;
  validation_id: string;
  issued_at: string;
  profiles: {
    full_name: string;
  };
  events: {
    title: string;
    workload_hours: number;
    event_date: string;
    study_groups: {
      name: string;
      logo_url: string | null;
    };
  };
}

export default function Certificate() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [certificate, setCertificate] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchCertificate();
    }
  }, [id]);

  const fetchCertificate = async () => {
    const { data, error } = await supabase
      .from('certificates')
      .select(`
        *,
        profiles (
          full_name
        ),
        events (
          title,
          workload_hours,
          event_date,
          study_groups (
            name,
            logo_url
          )
        )
      `)
      .eq('id', id)
      .single();

    if (!error && data) {
      setCertificate(data as CertificateData);
    }
    setLoading(false);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Certificado - ${certificate?.events.title}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-[600px] max-w-3xl mx-auto" />
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Certificado não encontrado</h1>
        <Button onClick={() => navigate('/dashboard')}>Voltar ao Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted py-8">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" />
              Compartilhar
            </Button>
            <LinkedInShareButton
              url={window.location.href}
              title={`Certificado: ${certificate.events.title}`}
              summary={`Participei do evento "${certificate.events.title}" organizado por ${certificate.events.study_groups.name} com carga horária de ${certificate.events.workload_hours} horas.`}
            />
            <Button className="gradient-primary" onClick={() => window.print()}>
              <Download className="h-4 w-4 mr-2" />
              Baixar PDF
            </Button>
          </div>
        </div>

        {/* Certificate */}
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden print:shadow-none">
          {/* Header */}
          <div className="gradient-hero px-8 py-12 text-center text-white">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                <span className="text-4xl">🦊</span>
              </div>
            </div>
            <h1 className="text-3xl font-display font-bold mb-2">Certificado de Participação</h1>
            <p className="text-white/80">Vulpy - Grupos de Estudo Universitários</p>
          </div>

          {/* Content */}
          <div className="px-8 py-12 text-center">
            <p className="text-lg text-muted-foreground mb-2">Certificamos que</p>
            <h2 className="text-3xl font-display font-bold text-foreground mb-6">
              {certificate.profiles.full_name}
            </h2>

            <p className="text-lg text-muted-foreground mb-2">participou do evento</p>
            <h3 className="text-2xl font-semibold text-primary mb-6">
              {certificate.events.title}
            </h3>

            <p className="text-muted-foreground mb-8">
              organizado por <span className="font-semibold">{certificate.events.study_groups.name}</span>,
              com carga horária de <span className="font-semibold">{certificate.events.workload_hours} horas</span>.
            </p>

            <div className="flex justify-center items-center gap-8 text-sm text-muted-foreground mb-8">
              <div>
                <p className="font-medium text-foreground">Data do Evento</p>
                <p>{format(new Date(certificate.events.event_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
              </div>
              <div className="w-px h-8 bg-border" />
              <div>
                <p className="font-medium text-foreground">Data de Emissão</p>
                <p>{format(new Date(certificate.issued_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
              </div>
            </div>

            {/* Validation */}
            <div className="inline-flex items-center gap-2 bg-success/10 text-success px-4 py-2 rounded-full">
              <CheckCircle className="h-5 w-5" />
              <span className="font-mono font-medium">{certificate.validation_id}</span>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-border px-8 py-6">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Logo size="sm" />
              </div>
              <p>
                Verifique em:{' '}
                <span className="font-medium text-primary">
                  {window.location.origin}/validar
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
