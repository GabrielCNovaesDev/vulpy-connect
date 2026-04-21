import { useMemo, useState } from 'react';
import { Check, X, AlertCircle, Mail } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { EVENT_AREAS, COURSES } from '@/lib/constants';

const MAX_AREAS = 8;

interface NewsletterPreferencesProps {
  enabled: boolean;
  areas: string[];
  onEnabledChange: (value: boolean) => void;
  onAreasChange: (value: string[]) => void;
}

export function NewsletterPreferences({
  enabled,
  areas,
  onEnabledChange,
  onAreasChange,
}: NewsletterPreferencesProps) {
  const [open, setOpen] = useState(false);

  const grouped = useMemo(() => {
    return COURSES.map((course) => ({
      ...course,
      areas: EVENT_AREAS.filter((a) => a.course === course.id),
    })).filter((c) => c.areas.length > 0);
  }, []);

  const isAtLimit = areas.length >= MAX_AREAS;

  const getAreaLabel = (id: string) =>
    EVENT_AREAS.find((a) => a.id === id)?.label ?? id;

  const toggleArea = (id: string) => {
    if (areas.includes(id)) {
      onAreasChange(areas.filter((a) => a !== id));
    } else if (!isAtLimit) {
      onAreasChange([...areas, id]);
    }
  };

  return (
    <div className="border-t pt-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor="newsletter_enabled" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Receber newsletter semanal de eventos
          </Label>
          <p className="text-xs text-muted-foreground">
            Toda segunda às 8h enviamos os eventos das suas áreas favoritas.
          </p>
        </div>
        <Switch
          id="newsletter_enabled"
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
      </div>

      {enabled && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>
              Áreas de interesse
              <span className="text-muted-foreground ml-2 text-sm font-normal">
                ({areas.length}/{MAX_AREAS})
              </span>
            </Label>
            {areas.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onAreasChange([])}
                className="h-auto py-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Limpar todas
              </Button>
            )}
          </div>

          {areas.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {areas.map((id) => (
                <Badge
                  key={id}
                  variant="secondary"
                  className="pl-2 pr-1 py-1 flex items-center gap-1"
                >
                  {getAreaLabel(id)}
                  <button
                    type="button"
                    onClick={() => toggleArea(id)}
                    className="ml-1 rounded-full p-0.5 hover:bg-background/50 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          {isAtLimit && (
            <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-500">
              <AlertCircle className="h-4 w-4" />
              Limite de {MAX_AREAS} áreas atingido
            </div>
          )}

          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start"
              >
                {areas.length === 0
                  ? 'Selecionar áreas...'
                  : `${areas.length} selecionada(s) - Clique para editar`}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="start">
              <div className="p-3 border-b border-border">
                <p className="text-sm font-medium">Áreas de interesse</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Selecione até {MAX_AREAS} áreas para personalizar sua newsletter
                </p>
              </div>
              <ScrollArea className="h-72">
                <div className="p-2 space-y-3">
                  {grouped.map((course) => (
                    <div key={course.id} className="space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground px-3 py-1">
                        {course.icon} {course.label}
                      </p>
                      {course.areas.map((area) => {
                        const isSelected = areas.includes(area.id);
                        const isDisabled = !isSelected && isAtLimit;
                        return (
                          <button
                            key={area.id}
                            type="button"
                            onClick={() => toggleArea(area.id)}
                            disabled={isDisabled}
                            className={cn(
                              'w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors',
                              isSelected
                                ? 'bg-primary/10 text-primary'
                                : 'hover:bg-muted',
                              isDisabled && 'opacity-50 cursor-not-allowed',
                            )}
                          >
                            <span>{area.label}</span>
                            {isSelected && <Check className="h-4 w-4" />}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  );
}
