import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';

/**
 * Listens for XP transactions and achievements in realtime and shows toasts.
 * Mount once in App layout.
 */
export function XPNotification() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const xpChannel = supabase
      .channel(`xp_tx_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'xp_transactions',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const tx = payload.new as any;
          toast.success(`+${tx.xp_amount} XP!`, {
            description: tx.description || 'Você ganhou experiência',
            icon: <Sparkles className="h-4 w-4 text-primary" />,
          });
        }
      )
      .subscribe();

    const achChannel = supabase
      .channel(`ach_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_achievements',
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          const row = payload.new as any;
          const { data: ach } = await supabase
            .from('achievements')
            .select('name, icon, description')
            .eq('id', row.achievement_id)
            .maybeSingle();
          if (ach) {
            toast.success(`🏆 Conquista desbloqueada!`, {
              description: `${ach.icon} ${ach.name} — ${ach.description}`,
              duration: 6000,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(xpChannel);
      supabase.removeChannel(achChannel);
    };
  }, [user]);

  return null;
}
