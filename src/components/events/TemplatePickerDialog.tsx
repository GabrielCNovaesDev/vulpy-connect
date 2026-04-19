import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BookTemplate, Clock, Tag } from 'lucide-react';

export interface EventTemplate {
  id: string;
  study_group_id: string;
  name: string;
  title: string | null;
  description: string | null;
  area: string | null;
  tags: string[] | null;
  modality: string | null;
  workload_hours: number | null;
  price: number | null;
  max_participants: number | null;
}

interface TemplatePickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studyGroupId: string | undefined;
  onSelect: (template: EventTemplate) => void;
}

export function TemplatePickerDialog({
  open,
  onOpenChange,
  studyGroupId,
  onSelect,
}: TemplatePickerDialogProps) {
  const [templates, setTemplates] = useState<EventTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && studyGroupId) {
      fetchTemplates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, studyGroupId]);

  const fetchTemplates = async () => {
    if (!studyGroupId) return;
    setLoading(true);
    const { data } = await (supabase as any)
      .from('event_templates')
      .select('*')
      .eq('study_group_id', studyGroupId)
      .order('created_at', { ascending: false });
    setTemplates((data as EventTemplate[]) || []);
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookTemplate className="h-5 w-5 text-primary" />
            Escolher Template
          </DialogTitle>
          <DialogDescription>
            Selecione um modelo salvo para preencher o formulário automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {loading ? (
            [...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
          ) : templates.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              <BookTemplate className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>Nenhum template salvo ainda.</p>
              <p className="text-xs mt-1">
                Marque "Salvar como template" ao criar um evento para começar.
              </p>
            </div>
          ) : (
            templates.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => {
                  onSelect(tpl);
                  onOpenChange(false);
                }}
                className="w-full text-left p-4 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-accent/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-1">
                  <h4 className="font-semibold">{tpl.name}</h4>
                  {tpl.modality && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                      {tpl.modality}
                    </span>
                  )}
                </div>
                {tpl.title && (
                  <p className="text-sm text-muted-foreground line-clamp-1">{tpl.title}</p>
                )}
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                  {tpl.workload_hours && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {tpl.workload_hours}h
                    </span>
                  )}
                  {tpl.area && (
                    <span className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      {tpl.area}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
