import { useState, useEffect } from 'react';
import { Filter, ChevronDown, ChevronUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DateRange } from 'react-day-picker';

interface StudyGroup {
  id: string;
  name: string;
}

interface AdvancedFiltersProps {
  dateRange: DateRange | undefined;
  onDateRangeChange: (range: DateRange | undefined) => void;
  workloadRange: [number, number];
  onWorkloadRangeChange: (range: [number, number]) => void;
  selectedGroup: string | null;
  onGroupChange: (groupId: string | null) => void;
}

export function AdvancedFilters({
  dateRange,
  onDateRangeChange,
  workloadRange,
  onWorkloadRangeChange,
  selectedGroup,
  onGroupChange,
}: AdvancedFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);

  useEffect(() => {
    fetchStudyGroups();
  }, []);

  const fetchStudyGroups = async () => {
    const { data } = await supabase
      .from('study_groups')
      .select('id, name')
      .order('name');

    if (data) {
      setStudyGroups(data);
    }
  };

  const hasAdvancedFilters = dateRange?.from || workloadRange[0] > 1 || workloadRange[1] < 20 || selectedGroup;

  const clearAdvancedFilters = () => {
    onDateRangeChange(undefined);
    onWorkloadRangeChange([1, 20]);
    onGroupChange(null);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="flex items-center gap-2">
        <CollapsibleTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            Filtros Avançados
            {isOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </CollapsibleTrigger>
        
        {hasAdvancedFilters && !isOpen && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAdvancedFilters}
            className="text-muted-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Limpar avançados
          </Button>
        )}
      </div>

      <CollapsibleContent className="mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg border border-border">
          {/* Date Range */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Período</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal">
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, 'dd/MM/yyyy')} - {format(dateRange.to, 'dd/MM/yyyy')}
                      </>
                    ) : (
                      format(dateRange.from, 'dd/MM/yyyy')
                    )
                  ) : (
                    <span className="text-muted-foreground">Selecione o período</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={onDateRangeChange}
                  numberOfMonths={2}
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Workload Range */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Carga Horária: {workloadRange[0]}h - {workloadRange[1]}h
            </label>
            <div className="pt-2 px-2">
              <Slider
                value={workloadRange}
                onValueChange={(value) => onWorkloadRangeChange(value as [number, number])}
                min={1}
                max={20}
                step={1}
              />
            </div>
          </div>

          {/* Study Group */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Grupo Organizador</label>
            <Select
              value={selectedGroup || ''}
              onValueChange={(v) => onGroupChange(v || null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos os grupos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os grupos</SelectItem>
                {studyGroups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Active Advanced Filters */}
        {hasAdvancedFilters && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-sm text-muted-foreground">Filtros avançados:</span>
            {dateRange?.from && (
              <Badge variant="secondary">
                {format(dateRange.from, 'dd/MM')}
                {dateRange.to && ` - ${format(dateRange.to, 'dd/MM')}`}
              </Badge>
            )}
            {(workloadRange[0] > 1 || workloadRange[1] < 20) && (
              <Badge variant="secondary">
                {workloadRange[0]}h - {workloadRange[1]}h
              </Badge>
            )}
            {selectedGroup && selectedGroup !== 'all' && (
              <Badge variant="secondary">
                {studyGroups.find((g) => g.id === selectedGroup)?.name || 'Grupo'}
              </Badge>
            )}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
