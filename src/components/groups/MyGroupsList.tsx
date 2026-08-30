import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Users, Crown } from 'lucide-react';

interface MembershipRow {
  role: 'owner' | 'admin' | 'member';
  study_groups: {
    id: string;
    name: string;
    area: string;
    logo_url: string | null;
  } | null;
}

interface MyGroupsListProps {
  userId: string;
  title?: string;
  emptyMessage?: string;
}

const roleLabel: Record<string, string> = {
  owner: 'Dono',
  admin: 'Admin',
  member: 'Membro',
};

export function MyGroupsList({
  userId,
  title = 'Meus grupos',
  emptyMessage = 'Você ainda não faz parte de nenhum grupo de estudo.',
}: MyGroupsListProps) {
  const [rows, setRows] = useState<MembershipRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchGroups = async () => {
      setLoading(true);
      const { data } = await (supabase as any)
        .from('group_members')
        .select('role, study_groups(id, name, area, logo_url)')
        .eq('user_id', userId);

      if (active) {
        setRows(((data ?? []) as MembershipRow[]).filter((r) => r.study_groups));
        setLoading(false);
      }
    };
    if (userId) fetchGroups();
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading || rows.length === 0) {
    if (loading) return null;
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          {title} ({rows.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <Link
            key={row.study_groups!.id}
            to={`/grupo/${row.study_groups!.id}`}
            className="flex items-center gap-3 rounded-xl border border-border/50 p-3 hover:bg-muted/50 transition-colors"
          >
            <Avatar className="h-10 w-10 rounded-lg">
              <AvatarImage src={row.study_groups!.logo_url || undefined} />
              <AvatarFallback className="rounded-lg">
                {row.study_groups!.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium truncate">{row.study_groups!.name}</p>
                {row.role === 'owner' ? (
                  <Badge className="bg-primary text-primary-foreground">
                    <Crown className="h-3 w-3 mr-1" />
                    {roleLabel[row.role]}
                  </Badge>
                ) : (
                  <Badge variant={row.role === 'admin' ? 'secondary' : 'outline'}>
                    {roleLabel[row.role]}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {row.study_groups!.area}
              </p>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
