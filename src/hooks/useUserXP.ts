import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getLevelProgress } from '@/lib/gamification';

export interface UserXPData {
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
}

export function useUserXP() {
  const { user } = useAuth();
  const [xp, setXp] = useState<UserXPData>({ total_xp: 0, level: 1, current_streak: 0, longest_streak: 0 });
  const [loading, setLoading] = useState(true);

  const fetchXP = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('user_xp')
      .select('total_xp, level, current_streak, longest_streak' as any)
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) setXp(data as any);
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
            const n = payload.new as any;
            setXp({
              total_xp: n.total_xp,
              level: n.level,
              current_streak: n.current_streak ?? 0,
              longest_streak: n.longest_streak ?? 0,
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
