import { useState, useMemo } from 'react';
import { Check, X, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  getSubcategoriesByCourse,
  getCourseFromArea,
  getSubcategoryLabel,
  MAX_SUBCATEGORIES,
  COURSES,
} from '@/lib/constants';

interface SubcategorySelectorProps {
  selectedArea: string;
  selectedSubcategories: string[];
  onSubcategoriesChange: (subcategories: string[]) => void;
  disabled?: boolean;
}

export function SubcategorySelector({
  selectedArea,
  selectedSubcategories,
  onSubcategoriesChange,
  disabled = false,
}: SubcategorySelectorProps) {
  const [open, setOpen] = useState(false);

  const courseId = getCourseFromArea(selectedArea);
  const availableSubcategories = useMemo(() => {
    return courseId ? getSubcategoriesByCourse(courseId) : [];
  }, [courseId]);

  const courseName = useMemo(() => {
    if (!courseId) return '';
    const course = COURSES.find(c => c.id === courseId);
    return course?.label || '';
  }, [courseId]);

  const isAtLimit = selectedSubcategories.length >= MAX_SUBCATEGORIES;

  const handleToggle = (subcategoryId: string) => {
    if (selectedSubcategories.includes(subcategoryId)) {
      onSubcategoriesChange(selectedSubcategories.filter(id => id !== subcategoryId));
    } else if (!isAtLimit) {
      onSubcategoriesChange([...selectedSubcategories, subcategoryId]);
    }
  };

  const handleRemove = (subcategoryId: string) => {
    onSubcategoriesChange(selectedSubcategories.filter(id => id !== subcategoryId));
  };

  const handleClearAll = () => {
    onSubcategoriesChange([]);
  };

  if (!selectedArea) {
    return (
      <div className="space-y-2">
        <Label className="text-muted-foreground">
          Subcategorias
        </Label>
        <div className="p-4 border border-dashed border-border rounded-lg text-center text-muted-foreground text-sm">
          Selecione uma área primeiro para ver as subcategorias disponíveis
        </div>
      </div>
    );
  }

  if (availableSubcategories.length === 0) {
    return (
      <div className="space-y-2">
        <Label className="text-muted-foreground">
          Subcategorias
        </Label>
        <div className="p-4 border border-dashed border-border rounded-lg text-center text-muted-foreground text-sm">
          Nenhuma subcategoria disponível para esta área
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>
          Subcategorias de {courseName}
          <span className="text-muted-foreground ml-2 text-sm font-normal">
            ({selectedSubcategories.length}/{MAX_SUBCATEGORIES})
          </span>
        </Label>
        {selectedSubcategories.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearAll}
            className="h-auto py-1 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            Limpar todas
          </Button>
        )}
      </div>

      {/* Selected subcategories display */}
      {selectedSubcategories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedSubcategories.map(id => (
            <Badge
              key={id}
              variant="secondary"
              className="pl-2 pr-1 py-1 flex items-center gap-1"
            >
              {getSubcategoryLabel(id)}
              <button
                type="button"
                onClick={() => handleRemove(id)}
                className="ml-1 rounded-full p-0.5 hover:bg-background/50 transition-colors"
                disabled={disabled}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Limit warning */}
      {isAtLimit && (
        <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-500">
          <AlertCircle className="h-4 w-4" />
          Limite de {MAX_SUBCATEGORIES} subcategorias atingido
        </div>
      )}

      {/* Subcategory selector popover */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start"
            disabled={disabled}
          >
            {selectedSubcategories.length === 0
              ? 'Selecionar subcategorias...'
              : `${selectedSubcategories.length} selecionada(s) - Clique para editar`}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <div className="p-3 border-b border-border">
            <p className="text-sm font-medium">
              Subcategorias de {courseName}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Selecione até {MAX_SUBCATEGORIES} subcategorias
            </p>
          </div>
          <ScrollArea className="h-64">
            <div className="p-2 space-y-1">
              {availableSubcategories.map(sub => {
                const isSelected = selectedSubcategories.includes(sub.id);
                const isDisabled = !isSelected && isAtLimit;
                
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleToggle(sub.id)}
                    disabled={isDisabled}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors',
                      isSelected
                        ? 'bg-primary/10 text-primary'
                        : 'hover:bg-muted',
                      isDisabled && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    <span>{sub.label}</span>
                    {isSelected && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </div>
  );
}
