import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  xp_reward: number;
  criteria: any;
}

export interface UserAchievement {
  achievement_id: string;
  earned_at: string;
}

export function useAchievements() {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unlocked, setUnlocked] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const [{ data: allData }, userData] = await Promise.all([
      supabase.from('achievements').select('*').order('xp_reward'),
      user
        ? supabase.from('user_achievements').select('achievement_id, earned_at').eq('user_id', user.id)
        : Promise.resolve({ data: [] }),
    ]);

    if (allData) setAchievements(allData as Achievement[]);
    if (userData.data) setUnlocked(userData.data as UserAchievement[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const unlockedIds = new Set(unlocked.map((u) => u.achievement_id));

  return {
    achievements,
    unlocked,
    unlockedIds,
    loading,
    isUnlocked: (id: string) => unlockedIds.has(id),
    refetch: fetchData,
  };
}
