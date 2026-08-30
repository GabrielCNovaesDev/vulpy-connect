import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { UserPlus, Trash2, Crown, Search, Loader2 } from 'lucide-react';

interface Member {
  id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
  profiles: {
    full_name: string;
    email: string;
    avatar_url: string | null;
  } | null;
}

interface FoundProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
}

interface TeamTabProps {
  groupId: string;
  canManage?: boolean;
}

export function TeamTab({ groupId, canManage = true }: TeamTabProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundProfile, setFoundProfile] = useState<FoundProfile | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('admin');
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);

  useEffect(() => {
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const fetchMembers = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('group_members')
      .select('id, user_id, role, joined_at, profiles(full_name, email, avatar_url)')
      .eq('group_id', groupId)
      .order('role', { ascending: true })
      .order('joined_at', { ascending: true });

    if (!error && data) {
      setMembers(data as Member[]);
    }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!searchEmail.trim()) return;
    setSearching(true);
    setFoundProfile(null);
    setSearchError(null);

    const { data: rows, error } = await (supabase as any).rpc(
      'find_profile_by_email',
      { p_email: searchEmail.trim().toLowerCase() },
    );
    const data = Array.isArray(rows) ? rows[0] : rows;

    if (error || !data) {
      setSearchError('Nenhum usuário encontrado com este email.');
    } else {
      // Check if already a member
      const alreadyMember = members.some((m) => m.user_id === data.id);
      if (alreadyMember) {
        setSearchError('Este usuário já é membro do grupo.');
      } else {
        setFoundProfile(data as FoundProfile);
      }
    }
    setSearching(false);
  };

  const handleAddAdmin = async () => {
    if (!foundProfile || !user) return;
    setAdding(true);

    const { error } = await (supabase as any).from('group_members').insert({
      group_id: groupId,
      user_id: foundProfile.id,
      role: inviteRole,
      invited_by: user.id,
    });

    if (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível adicionar a pessoa.',
        variant: 'destructive',
      });
    } else {
      toast({
        title: inviteRole === 'admin' ? 'Admin adicionado!' : 'Membro adicionado!',
        description: `${foundProfile.full_name} agora faz parte da equipe e foi inscrito(a) automaticamente nos próximos eventos.`,
      });
      setInviteOpen(false);
      setSearchEmail('');
      setFoundProfile(null);
      setInviteRole('admin');
      fetchMembers();
    }
    setAdding(false);
  };

  const handleRemove = async () => {
    if (!removeTarget) return;

    const { error } = await (supabase as any)
      .from('group_members')
      .delete()
      .eq('id', removeTarget.id);

    if (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível remover o membro.',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Membro removido',
        description: `${removeTarget.profiles?.full_name} foi removido do grupo.`,
      });
      fetchMembers();
    }
    setRemoveTarget(null);
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Equipe do grupo</h2>
          <p className="text-sm text-muted-foreground">
            {canManage
              ? 'Gerencie quem pode administrar o grupo e os eventos.'
              : 'Conheça quem faz parte da equipe do grupo.'}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setInviteOpen(true)} className="gradient-primary">
            <UserPlus className="h-4 w-4 mr-2" />
            Adicionar à equipe
          </Button>
        )}
      </div>

      {loading ? (
        <Card className="border-border/50">
          <CardContent className="py-8 text-center text-muted-foreground">
            Carregando membros...
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {members.map((member) => (
            <Card key={member.id} className="border-border/50 hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <Link
                  to={`/aluno/${member.user_id}`}
                  className="flex items-center gap-3 min-w-0 flex-1 group"
                >
                  <Avatar className="h-11 w-11">
                    <AvatarImage src={member.profiles?.avatar_url || undefined} />
                    <AvatarFallback>
                      {member.profiles?.full_name
                        ? getInitials(member.profiles.full_name)
                        : '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium truncate group-hover:text-primary transition-colors">
                        {member.profiles?.full_name || 'Usuário'}
                      </p>
                      {member.role === 'owner' ? (
                        <Badge className="bg-primary text-primary-foreground">
                          <Crown className="h-3 w-3 mr-1" />
                          Dono
                        </Badge>
                      ) : member.role === 'admin' ? (
                        <Badge variant="secondary">Admin</Badge>
                      ) : (
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                          Membro
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {member.profiles?.email} • Entrou em{' '}
                      {format(new Date(member.joined_at), "dd/MM/yyyy", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                </Link>
                {canManage && member.role !== 'owner' && member.user_id !== user?.id && (

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setRemoveTarget(member)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Remover
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Invite Dialog */}
      <Dialog
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open);
          if (!open) {
            setSearchEmail('');
            setFoundProfile(null);
            setSearchError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar à equipe</DialogTitle>
            <DialogDescription>
              Busque um usuário cadastrado e escolha o nível de acesso na equipe do grupo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="email@exemplo.com"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
              />
              <Button onClick={handleSearch} disabled={searching || !searchEmail.trim()}>
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>

            {searchError && (
              <p className="text-sm text-destructive">{searchError}</p>
            )}

            {foundProfile && (
              <Card className="border-primary/40">
                <CardContent className="p-4 flex items-center gap-3">
                  <Avatar className="h-11 w-11">
                    <AvatarImage src={foundProfile.avatar_url || undefined} />
                    <AvatarFallback>{getInitials(foundProfile.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{foundProfile.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {foundProfile.email}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {foundProfile && (
              <div className="space-y-2">
                <Label className="text-sm">Nível de acesso</Label>
                <RadioGroup
                  value={inviteRole}
                  onValueChange={(v) => setInviteRole(v as 'admin' | 'member')}
                  className="space-y-2"
                >
                  <div className="flex items-start gap-2 rounded-md border border-border/50 p-3">
                    <RadioGroupItem value="admin" id="role-admin" className="mt-1" />
                    <Label htmlFor="role-admin" className="cursor-pointer font-normal">
                      <span className="font-medium">Admin</span>
                      <p className="text-xs text-muted-foreground">
                        Pode criar, editar e publicar eventos, e gerenciar a equipe.
                      </p>
                    </Label>
                  </div>
                  <div className="flex items-start gap-2 rounded-md border border-border/50 p-3">
                    <RadioGroupItem value="member" id="role-member" className="mt-1" />
                    <Label htmlFor="role-member" className="cursor-pointer font-normal">
                      <span className="font-medium">Membro</span>
                      <p className="text-xs text-muted-foreground">
                        Acesso interno e inscrição automática em eventos. Não altera cadastro do grupo nem gerencia equipe.
                      </p>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleAddAdmin}
              disabled={!foundProfile || adding}
              className="gradient-primary"
            >
              {adding ? 'Adicionando...' : inviteRole === 'admin' ? 'Adicionar como Admin' : 'Adicionar como Membro'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Confirmation */}
      <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover admin?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTarget?.profiles?.full_name} perderá o acesso à administração do grupo.
              Esta ação pode ser revertida convidando o usuário novamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
