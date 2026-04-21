import { useEffect, useRef, useState, useCallback, KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare, Send, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatAuthor {
  id?: string;
  full_name: string;
  avatar_url: string | null;
}

interface ChatMessage {
  id: string;
  user_id: string;
  message: string;
  created_at: string;
  profiles: ChatAuthor | null;
}

interface Props {
  eventId: string;
  isRegistered: boolean;
}

const MAX_LEN = 1000;

const getInitials = (name?: string) =>
  (name || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

export function EventChat({ eventId, isRegistered }: Props) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (smooth = true) => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
      }
    });
  };

  const fetchAuthors = useCallback(async (rows: any[]): Promise<ChatMessage[]> => {
    const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
    if (userIds.length === 0) return [];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url')
      .in('id', userIds);
    const map = new Map((profiles || []).map((p) => [p.id, p]));
    return rows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      message: r.message,
      created_at: r.created_at,
      profiles: (map.get(r.user_id) as ChatAuthor) || null,
    }));
  }, []);

  const fetchMessages = useCallback(async () => {
    const { data, error } = await supabase
      .from('event_chat' as any)
      .select('id, user_id, message, created_at')
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Failed to load chat', error);
      setLoading(false);
      return;
    }

    const ordered = ((data || []) as any[]).slice().reverse();
    const enriched = await fetchAuthors(ordered);
    setMessages(enriched);
    setLoading(false);
    scrollToBottom(false);
  }, [eventId, fetchAuthors]);

  useEffect(() => {
    if (!isRegistered) {
      setLoading(false);
      return;
    }
    fetchMessages();

    const channel = supabase
      .channel(`event-chat-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'event_chat',
          filter: `event_id=eq.${eventId}`,
        },
        async (payload) => {
          const row = payload.new as any;
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [
              ...prev,
              {
                id: row.id,
                user_id: row.user_id,
                message: row.message,
                created_at: row.created_at,
                profiles: null,
              },
            ];
          });
          // enrich author async
          const enriched = await fetchAuthors([row]);
          if (enriched[0]) {
            setMessages((prev) =>
              prev.map((m) => (m.id === row.id ? enriched[0] : m))
            );
          }
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, isRegistered, fetchMessages, fetchAuthors]);

  const handleSend = async () => {
    if (!user) return;
    const text = input.trim();
    if (!text) return;
    if (text.length > MAX_LEN) {
      toast({
        title: 'Mensagem muito longa',
        description: `Máximo de ${MAX_LEN} caracteres.`,
        variant: 'destructive',
      });
      return;
    }
    setSending(true);
    const { error } = await supabase.from('event_chat' as any).insert({
      event_id: eventId,
      user_id: user.id,
      message: text,
    });
    setSending(false);
    if (error) {
      toast({
        title: 'Erro ao enviar',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <section id="chat" className="space-y-4 scroll-mt-24">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">Chat do Evento</h2>
        {isRegistered && messages.length > 0 && (
          <span className="text-sm font-normal text-muted-foreground">
            ({messages.length})
          </span>
        )}
      </div>

      <Card className="border-border/50 overflow-hidden relative">
        {/* Messages area */}
        <div
          ref={scrollRef}
          className="h-[400px] overflow-y-auto p-4 space-y-3 bg-muted/20"
        >
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex gap-2">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-12 flex-1 rounded-2xl" />
                </div>
              ))}
            </div>
          ) : !isRegistered ? (
            <div className="h-full flex items-center justify-center" />
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-sm text-muted-foreground gap-2">
              <MessageSquare className="h-8 w-8 opacity-40" />
              <p>Nenhuma mensagem ainda. Quebre o gelo!</p>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.user_id === user?.id;
              return (
                <div
                  key={m.id}
                  className={cn(
                    'flex gap-2 items-end',
                    isMine ? 'flex-row-reverse' : 'flex-row'
                  )}
                >
                  <Link
                    to={m.profiles?.id ? `/aluno/${m.profiles.id}` : '#'}
                    className="shrink-0"
                  >
                    <Avatar className="h-8 w-8 border border-border">
                      <AvatarImage src={m.profiles?.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                        {getInitials(m.profiles?.full_name)}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div
                    className={cn(
                      'max-w-[78%] rounded-2xl px-3 py-2',
                      isMine
                        ? 'bg-primary/10 border border-primary/20 rounded-br-md'
                        : 'bg-card border border-border rounded-bl-md'
                    )}
                  >
                    <div
                      className={cn(
                        'flex items-baseline gap-2 mb-0.5',
                        isMine && 'flex-row-reverse'
                      )}
                    >
                      <span className="text-xs font-semibold truncate">
                        {isMine ? 'Você' : m.profiles?.full_name || 'Usuário'}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {formatTime(m.created_at)}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-words text-foreground/90">
                      {m.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input bar */}
        {isRegistered && user && profile ? (
          <div className="border-t border-border bg-background p-3 flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_LEN))}
              onKeyDown={handleKeyDown}
              placeholder="Escreva uma mensagem... (Enter para enviar)"
              rows={1}
              className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-h-32"
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={sending || !input.trim()}
              aria-label="Enviar"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="border-t border-border bg-background p-3 text-center text-xs text-muted-foreground">
            {user
              ? 'Apenas inscritos no evento podem enviar mensagens.'
              : 'Faça login e inscreva-se para participar do chat.'}
          </div>
        )}

        {/* Locked overlay */}
        {!isRegistered && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold">Chat exclusivo para inscritos</p>
              <p className="text-sm text-muted-foreground mt-1">
                Inscreva-se no evento para participar das conversas em tempo real.
              </p>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}
