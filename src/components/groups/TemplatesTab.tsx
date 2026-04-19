import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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
import { BookTemplate, Clock, Trash2, ArrowRight } from 'lucide-react';

interface Template {
  id: string;
  name: string;
  title: string | null;
  modality: string | null;
  workload_hours: number | null;
}

interface TemplatesTabProps {
  studyGroupId: string | undefined;
}

export function TemplatesTab({ studyGroupId }: TemplatesTabProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (studyGroupId) fetchTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyGroupId]);

  const fetchTemplates = async () => {
    if (!studyGroupId) return;
    setLoading(true);
    const { data } = await (supabase as any)
      .from('event_templates')
      .select('id, name, title, modality, workload_hours')
      .eq('study_group_id', studyGroupId)
      .order('created_at', { ascending: false });
    setTemplates((data as Template[]) || []);
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await (supabase as any)
      .from('event_templates')
      .delete()
      .eq('id', deleteId);
    if (error) {
      toast({
        title: 'Erro ao excluir',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setTemplates((prev) => prev.filter((t) => t.id !== deleteId));
      toast({ title: 'Template excluído.' });
    }
    setDeleteId(null);
  };

  if (loading) {
    return (
      <div className="grid gap-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <Card className="border-border/50">
        <CardContent className="py-12 text-center">
          <BookTemplate className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Nenhum template</h3>
          <p className="text-muted-foreground">
            Salve um evento como template ao criá-lo para reutilizá-lo depois.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-4">
        {templates.map((tpl) => (
          <Card key={tpl.id} className="border-border/50">
            <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <BookTemplate className="h-4 w-4 text-primary shrink-0" />
                  <h3 className="font-semibold truncate">{tpl.name}</h3>
                  {tpl.modality && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                      {tpl.modality}
                    </span>
                  )}
                </div>
                {tpl.title && (
                  <p className="text-sm text-muted-foreground line-clamp-1 mb-1">
                    {tpl.title}
                  </p>
                )}
                {tpl.workload_hours && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {tpl.workload_hours}h
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="gradient-primary"
                  onClick={() => navigate(`/grupo/criar-evento?template=${tpl.id}`)}
                >
                  Usar
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteId(tpl.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir template?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O template será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
