import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Hourglass } from 'lucide-react';

interface WaitlistEntry {
  id: string;
  position: number;
  created_at: string;
  profiles: {
    full_name: string;
    avatar_url: string | null;
  } | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string | null;
  eventTitle?: string;
}

const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

export function WaitlistDialog({ open, onOpenChange, eventId, eventTitle }: Props) {
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && eventId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, eventId]);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('event_waitlist')
      .select('id, position, created_at, profiles(full_name, avatar_url)')
      .eq('event_id', eventId!)
      .order('position', { ascending: true });

    setEntries((data as any) || []);
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Hourglass className="h-5 w-5 text-primary" />
            Lista de Espera
          </DialogTitle>
          <DialogDescription>
            {eventTitle ? `Pessoas aguardando vaga em "${eventTitle}".` : 'Pessoas aguardando vaga.'}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto -mx-2 px-2">
          {loading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Ninguém na fila de espera ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-card"
                >
                  <span className="text-sm font-bold text-muted-foreground w-8">
                    #{entry.position}
                  </span>
                  <Avatar className="h-10 w-10 border-2 border-primary/20">
                    <AvatarImage src={entry.profiles?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {getInitials(entry.profiles?.full_name || '?')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {entry.profiles?.full_name || 'Usuário'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Entrou em{' '}
                      {format(new Date(entry.created_at), "dd/MM/yyyy 'às' HH:mm", {
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
