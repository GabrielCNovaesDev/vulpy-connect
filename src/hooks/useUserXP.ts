import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getLevelProgress } from '@/lib/gamification';

export interface UserXPData {
  total_xp: number;
  level: number;
}

export function useUserXP() {
  const { user } = useAuth();
  const [xp, setXp] = useState<UserXPData>({ total_xp: 0, level: 1 });
  const [loading, setLoading] = useState(true);

  const fetchXP = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('user_xp')
      .select('total_xp, level')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) setXp(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchXP();

    if (!user) return;

    // Realtime subscription for XP changes
    const channel = supabase
      .channel(`user_xp_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_xp',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new && 'total_xp' in payload.new) {
            setXp({
              total_xp: (payload.new as any).total_xp,
              level: (payload.new as any).level,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const progress = getLevelProgress(xp.total_xp);

  return { xp, progress, loading, refetch: fetchXP };
}
