import { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface FollowButtonProps {
  groupId: string;
  className?: string;
  onFollowChange?: (isFollowing: boolean) => void;
}

export function FollowButton({ groupId, className, onFollowChange }: FollowButtonProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) checkFollowStatus();
  }, [user, groupId]);

  const checkFollowStatus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('group_followers')
      .select('id')
      .eq('group_id', groupId)
      .eq('user_id', user.id)
      .maybeSingle();
    setIsFollowing(!!data);
  };

  const handleToggleFollow = async () => {
    if (!user) {
      toast({ title: 'Faça login para seguir grupos', variant: 'destructive' });
      return;
    }

    setLoading(true);

    if (isFollowing) {
      const { error } = await supabase
        .from('group_followers')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (!error) {
        setIsFollowing(false);
        toast({ title: 'Você deixou de seguir este grupo' });
        onFollowChange?.(false);
      }
    } else {
      const { error } = await supabase
        .from('group_followers')
        .insert({ group_id: groupId, user_id: user.id });

      if (!error) {
        setIsFollowing(true);
        toast({ title: 'Você está seguindo este grupo!' });
        onFollowChange?.(true);
      }
    }

    setLoading(false);
  };

  return (
    <Button
      variant={isFollowing ? 'default' : 'outline'}
      onClick={handleToggleFollow}
      disabled={loading}
      className={cn(
        isFollowing && 'bg-pink-500 hover:bg-pink-600 text-white border-pink-500',
        className
      )}
    >
      <Heart className={cn('h-4 w-4 mr-2', isFollowing && 'fill-current')} />
      {isFollowing ? 'Seguindo' : 'Seguir'}
    </Button>
  );
}
