import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Loader2, MailMinus, CheckCircle2, AlertCircle } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

type State =
  | { kind: 'loading' }
  | { kind: 'valid' }
  | { kind: 'already' }
  | { kind: 'invalid' }
  | { kind: 'submitting' }
  | { kind: 'success' }
  | { kind: 'error'; message: string };

const Unsubscribe = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!token) {
      setState({ kind: 'invalid' });
      return;
    }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON_KEY } },
        );
        const json = await res.json();
        if (!res.ok) {
          setState({ kind: 'invalid' });
          return;
        }
        if (json.valid === false && json.reason === 'already_unsubscribed') {
          setState({ kind: 'already' });
          return;
        }
        if (json.valid === true) {
          setState({ kind: 'valid' });
          return;
        }
        setState({ kind: 'invalid' });
      } catch {
        setState({ kind: 'error', message: 'Erro de rede ao validar o link.' });
      }
    })();
  }, [token]);

  const handleConfirm = async () => {
    if (!token) return;
    setState({ kind: 'submitting' });
    const { data, error } = await supabase.functions.invoke('handle-email-unsubscribe', {
      body: { token },
    });
    if (error) {
      setState({ kind: 'error', message: 'Não foi possível processar. Tente novamente.' });
      return;
    }
    if (data?.success) {
      setState({ kind: 'success' });
    } else if (data?.reason === 'already_unsubscribed') {
      setState({ kind: 'already' });
    } else {
      setState({ kind: 'error', message: 'Resposta inesperada. Tente novamente.' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MailMinus className="h-6 w-6" />
          </div>
          <CardTitle>Cancelar inscrição de emails</CardTitle>
          <CardDescription>
            Você não receberá mais emails transacionais da Vulpy Connect neste endereço.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {state.kind === 'loading' && (
            <div className="flex items-center justify-center py-6 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Validando link...
            </div>
          )}

          {state.kind === 'valid' && (
            <Button onClick={handleConfirm} className="w-full" size="lg">
              Confirmar cancelamento
            </Button>
          )}

          {state.kind === 'submitting' && (
            <Button disabled className="w-full" size="lg">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Processando...
            </Button>
          )}

          {state.kind === 'success' && (
            <div className="flex flex-col items-center gap-2 py-4">
              <CheckCircle2 className="h-10 w-10 text-success" />
              <p className="font-medium">Cancelamento confirmado</p>
              <p className="text-sm text-muted-foreground">
                Você não receberá mais nossos emails.
              </p>
            </div>
          )}

          {state.kind === 'already' && (
            <div className="flex flex-col items-center gap-2 py-4">
              <CheckCircle2 className="h-10 w-10 text-success" />
              <p className="font-medium">Você já havia cancelado</p>
              <p className="text-sm text-muted-foreground">Não é necessária nenhuma ação.</p>
            </div>
          )}

          {state.kind === 'invalid' && (
            <div className="flex flex-col items-center gap-2 py-4">
              <AlertCircle className="h-10 w-10 text-destructive" />
              <p className="font-medium">Link inválido ou expirado</p>
              <p className="text-sm text-muted-foreground">
                Verifique o link no email ou entre em contato com o suporte.
              </p>
            </div>
          )}

          {state.kind === 'error' && (
            <div className="flex flex-col items-center gap-2 py-4">
              <AlertCircle className="h-10 w-10 text-destructive" />
              <p className="font-medium">Erro</p>
              <p className="text-sm text-muted-foreground">{state.message}</p>
            </div>
          )}

          <Link to="/" className="block text-sm text-muted-foreground hover:text-primary">
            Voltar para o início
          </Link>
        </CardContent>
      </Card>
    </div>
  );
};

export default Unsubscribe;
