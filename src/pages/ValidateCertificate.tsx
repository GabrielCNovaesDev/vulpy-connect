import { Seo } from '@/components/seo/Seo';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Logo } from '@/components/ui/Logo';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, CheckCircle, XCircle, Award } from 'lucide-react';

export default function ValidateCertificate() {
  const [validationId, setValidationId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);

  const handleValidate = async () => {
    if (!validationId.trim()) return;
    setLoading(true);
    setNotFound(false);
    setResult(null);

    const { data, error } = await supabase
      .from('certificates')
      .select(`*, profiles(full_name), events(title, workload_hours, event_date, study_groups(name))`)
      .eq('validation_id', validationId.trim().toUpperCase())
      .single();

    setLoading(false);
    if (error || !data) {
      setNotFound(true);
    } else {
      setResult(data);
    }
  };

  return (
    <div className="min-h-screen bg-muted flex items-center justify-center p-4">
      <Seo
        title="Validar Certificado | Vulpy"
        description="Confira a autenticidade de um certificado emitido pela Vulpy informando o código de validação."
        path="/validar"
      />
      <Card className="w-full max-w-md border-border/50 shadow-xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4"><Logo size="lg" /></div>
          <CardTitle className="text-2xl font-display">Validar Certificado</CardTitle>
          <CardDescription>Digite o código de validação do certificado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-2">
            <Input
              placeholder="VULPY-XXXXXXXX"
              value={validationId}
              onChange={(e) => setValidationId(e.target.value.toUpperCase())}
              className="font-mono"
            />
            <Button onClick={handleValidate} disabled={loading} className="gradient-primary">
              <Search className="h-4 w-4" />
            </Button>
          </div>

          {notFound && (
            <div className="flex items-center gap-3 p-4 bg-destructive/10 rounded-lg text-destructive">
              <XCircle className="h-6 w-6" />
              <div>
                <p className="font-medium">Certificado não encontrado</p>
                <p className="text-sm">Verifique o código e tente novamente.</p>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-success/10 rounded-lg text-success">
                <CheckCircle className="h-6 w-6" />
                <div>
                  <p className="font-medium">Certificado Válido!</p>
                  <p className="text-sm">Este certificado é autêntico.</p>
                </div>
              </div>
              <div className="bg-card rounded-lg p-4 space-y-3 border">
                <div className="flex items-center gap-2 text-primary"><Award className="h-5 w-5" /><span className="font-semibold">{result.events.title}</span></div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><p className="text-muted-foreground">Participante</p><p className="font-medium">{result.profiles.full_name}</p></div>
                  <div><p className="text-muted-foreground">Carga Horária</p><p className="font-medium">{result.events.workload_hours}h</p></div>
                  <div><p className="text-muted-foreground">Grupo</p><p className="font-medium">{result.events.study_groups.name}</p></div>
                  <div><p className="text-muted-foreground">Data</p><p className="font-medium">{format(new Date(result.events.event_date), 'dd/MM/yyyy', { locale: ptBR })}</p></div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
