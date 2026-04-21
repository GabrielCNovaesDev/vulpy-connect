import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageCircle, Trash2, Reply, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface CommentAuthor {
  id?: string;
  full_name: string;
  avatar_url: string | null;
}

interface RawComment {
  id: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  user_id: string;
  profiles: CommentAuthor | null;
}

interface CommentNode extends RawComment {
  replies: RawComment[];
}

interface Props {
  eventId: string;
  eventStatus: string;
}

const MAX_LEN = 500;

const getInitials = (name?: string) =>
  (name || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

export function EventComments({ eventId }: Props) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<CommentNode[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const fetchComments = useCallback(async () => {
    const { data, error } = await supabase
      .from('event_comments' as any)
      .select(
        'id, content, created_at, parent_id, user_id, profiles(id, full_name, avatar_url)'
      )
      .eq('event_id', eventId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('Failed to load comments', error);
      setLoading(false);
      return;
    }

    const all = (data || []) as unknown as RawComment[];
    const roots = all
      .filter((c) => !c.parent_id)
      .slice(0, 50)
      .map<CommentNode>((c) => ({
        ...c,
        replies: all
          .filter((r) => r.parent_id === c.id)
          .sort(
            (a, b) =>
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          ),
      }));
    setComments(roots);
    setLoading(false);
  }, [eventId]);

  useEffect(() => {
    fetchComments();

    const channel = supabase
      .channel(`event-comments-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_comments',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, fetchComments]);

  const handleSubmit = async (parentId: string | null, text: string) => {
    if (!user) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_LEN) {
      toast({
        title: 'Comentário muito longo',
        description: `Máximo de ${MAX_LEN} caracteres.`,
        variant: 'destructive',
      });
      return;
    }

    const { error } = await supabase.from('event_comments' as any).insert({
      event_id: eventId,
      user_id: user.id,
      content: trimmed,
      parent_id: parentId,
    });

    if (error) {
      toast({
        title: 'Erro ao publicar',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
    // Realtime will refresh, but also refetch to be safe
    fetchComments();
  };

  const handleNewComment = async () => {
    setSubmitting(true);
    try {
      await handleSubmit(null, newComment);
      setNewComment('');
    } catch {
      // already toasted
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (parentId: string) => {
    setReplySubmitting(true);
    try {
      await handleSubmit(parentId, replyText);
      setReplyText('');
      setReplyingTo(null);
    } catch {
      // already toasted
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    const { error } = await supabase
      .from('event_comments' as any)
      .delete()
      .eq('id', commentId);
    if (error) {
      toast({
        title: 'Erro ao excluir',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      fetchComments();
    }
  };

  const totalCount = comments.reduce((acc, c) => acc + 1 + c.replies.length, 0);

  const renderComment = (c: RawComment, isReply = false) => {
    const isOwner = user?.id === c.user_id;
    const author = c.profiles;
    return (
      <div
        key={c.id}
        className={`flex gap-3 ${isReply ? 'ml-10 md:ml-12' : ''}`}
      >
        <Link to={author?.id ? `/aluno/${author.id}` : '#'} className="shrink-0">
          <Avatar className="h-9 w-9 border border-border">
            <AvatarImage src={author?.avatar_url || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {getInitials(author?.full_name)}
            </AvatarFallback>
          </Avatar>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="rounded-2xl bg-muted/60 px-4 py-2.5">
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="text-sm font-semibold truncate">
                {author?.full_name || 'Usuário'}
              </span>
              <span className="text-[11px] text-muted-foreground shrink-0">
                {formatDistanceToNow(new Date(c.created_at), {
                  addSuffix: true,
                  locale: ptBR,
                })}
              </span>
            </div>
            <p className="text-sm whitespace-pre-wrap break-words text-foreground/90">
              {c.content}
            </p>
          </div>
          <div className="flex items-center gap-1 mt-1 ml-2">
            {!isReply && user && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setReplyingTo(replyingTo === c.id ? null : c.id);
                  setReplyText('');
                }}
              >
                <Reply className="h-3.5 w-3.5 mr-1" />
                Responder
              </Button>
            )}
            {isOwner && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                onClick={() => handleDelete(c.id)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Excluir
              </Button>
            )}
          </div>

          {replyingTo === c.id && (
            <div className="mt-2 flex gap-2">
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value.slice(0, MAX_LEN))}
                placeholder="Escreva sua resposta..."
                rows={2}
                className="resize-none text-sm"
                autoFocus
              />
              <div className="flex flex-col gap-1">
                <Button
                  size="sm"
                  onClick={() => handleReply(c.id)}
                  disabled={replySubmitting || !replyText.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setReplyingTo(null);
                    setReplyText('');
                  }}
                >
                  ✕
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">
          Perguntas e Comentários
          {!loading && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({totalCount})
            </span>
          )}
        </h2>
      </div>

      {/* New comment form */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          {user && profile ? (
            <div className="flex gap-3">
              <Avatar className="h-9 w-9 border border-border shrink-0">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {getInitials(profile.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value.slice(0, MAX_LEN))}
                  placeholder="Faça uma pergunta ou compartilhe um comentário..."
                  rows={3}
                  className="resize-none"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {newComment.length}/{MAX_LEN}
                  </span>
                  <Button
                    onClick={handleNewComment}
                    disabled={submitting || !newComment.trim()}
                    size="sm"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {submitting ? 'Publicando...' : 'Comentar'}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-3 text-sm text-muted-foreground">
              <Link to="/auth" className="text-primary font-medium hover:underline">
                Faça login
              </Link>{' '}
              para deixar um comentário ou pergunta.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Comments list */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-16 flex-1 rounded-2xl" />
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <Card className="border-border/50 border-dashed">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nenhum comentário ainda. Seja o primeiro a perguntar!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {comments.map((c) => (
            <div key={c.id} className="space-y-3">
              {renderComment(c, false)}
              {c.replies.length > 0 && (
                <div className="space-y-3">
                  {c.replies.map((r) => renderComment(r, true))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
