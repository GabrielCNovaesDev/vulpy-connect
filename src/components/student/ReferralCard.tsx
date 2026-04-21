import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Gift, Copy, Check, Users, Sparkles } from 'lucide-react';

export function ReferralCard() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      // Fetch referral_code separately (column may not be in generated types yet)
      const { data: prof } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();
      // Use raw select with cast to read referral_code
      const { data: codeRow } = await (supabase.from('profiles') as any)
        .select('referral_code')
        .eq('id', user.id)
        .maybeSingle();
      setReferralCode(codeRow?.referral_code || null);

      const { count: c } = await (supabase.from('referrals') as any)
        .select('id', { count: 'exact', head: true })
        .eq('referrer_id', user.id);
      setCount(c || 0);
      setLoading(false);
      void prof;
    };
    load();
  }, [user]);

  const referralUrl = referralCode
    ? `${window.location.origin}/auth?tab=signup&ref=${referralCode}`
    : '';

  const handleCopy = async () => {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      toast({
        title: 'Link copiado!',
        description: 'Compartilhe com seus amigos para ganhar XP.',
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Copie manualmente o link abaixo.',
        variant: 'destructive',
      });
    }
  };

  if (!profile) return null;

  return (
    <Card className="border-border/50 bg-gradient-to-br from-primary/5 via-background to-success/5">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Gift className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-base">Convide amigos, ganhe XP</h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                  <Sparkles className="h-3 w-3" />
                  +200 XP
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Ganhe <strong>200 XP</strong> para cada amigo que se cadastrar com seu link.
              </p>

              <div className="mt-3 flex flex-col sm:flex-row gap-2">
                <Input
                  readOnly
                  value={loading ? 'Carregando...' : referralUrl}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="font-mono text-xs h-10 bg-background"
                />
                <Button
                  onClick={handleCopy}
                  disabled={loading || !referralUrl}
                  className="shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-2" /> Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" /> Copiar link
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 md:flex-col md:items-end md:text-right border-t md:border-t-0 md:border-l border-border md:pl-6 pt-4 md:pt-0">
            <Users className="h-4 w-4 text-muted-foreground md:hidden" />
            <div>
              <div className="text-2xl font-bold text-primary leading-none">
                {loading ? '—' : count}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {count === 1 ? 'amigo convidado' : 'amigos convidados'}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
