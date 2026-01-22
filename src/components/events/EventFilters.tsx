import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { EVENT_AREAS, COURSE_SUBCATEGORIES, getCourseFromArea, getSubcategoryLabel } from '@/lib/constants';

interface EventFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedArea: string | null;
  onAreaChange: (area: string | null) => void;
  selectedModality: string | null;
  onModalityChange: (modality: string | null) => void;
  selectedPrice: string | null;
  onPriceChange: (price: string | null) => void;
  selectedSubcategory: string | null;
  onSubcategoryChange: (subcategory: string | null) => void;
  mainCourse?: string | null;
}

export function EventFilters({
  searchQuery,
  onSearchChange,
  selectedArea,
  onAreaChange,
  selectedModality,
  onModalityChange,
  selectedPrice,
  onPriceChange,
  selectedSubcategory,
  onSubcategoryChange,
  mainCourse,
}: EventFiltersProps) {
  const filteredAreas = mainCourse 
    ? EVENT_AREAS.filter(area => area.course === mainCourse)
    : EVENT_AREAS;

  // Get subcategories based on selected area or main course
  const courseForSubcategories = selectedArea 
    ? getCourseFromArea(selectedArea) 
    : mainCourse;
  
  const availableSubcategories = courseForSubcategories 
    ? COURSE_SUBCATEGORIES[courseForSubcategories] || []
    : [];

  const hasFilters = selectedArea || selectedModality || selectedPrice || selectedSubcategory;

  const clearFilters = () => {
    onAreaChange(null);
    onModalityChange(null);
    onPriceChange(null);
    onSubcategoryChange(null);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar eventos..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 h-12 bg-card border-border"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={selectedArea || ''} onValueChange={(v) => {
          onAreaChange(v || null);
          // Clear subcategory when area changes
          if (v !== selectedArea) {
            onSubcategoryChange(null);
          }
        }}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Área" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as áreas</SelectItem>
            {filteredAreas.map((area) => (
              <SelectItem key={area.id} value={area.id}>
                {area.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {availableSubcategories.length > 0 && (
          <Select value={selectedSubcategory || ''} onValueChange={(v) => onSubcategoryChange(v || null)}>
            <SelectTrigger className="w-[180px] bg-card">
              <SelectValue placeholder="Subcategoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas subcategorias</SelectItem>
              {availableSubcategories.map((sub) => (
                <SelectItem key={sub.id} value={sub.id}>
                  {sub.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={selectedModality || ''} onValueChange={(v) => onModalityChange(v || null)}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Modalidade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="online">Online</SelectItem>
            <SelectItem value="presencial">Presencial</SelectItem>
            <SelectItem value="hibrido">Híbrido</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedPrice || ''} onValueChange={(v) => onPriceChange(v || null)}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Preço" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="free">Gratuito</SelectItem>
            <SelectItem value="paid">Pago</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-10">
            <X className="h-4 w-4 mr-1" />
            Limpar filtros
          </Button>
        )}
      </div>

      {hasFilters && (
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Filtros ativos:</span>
          {selectedArea && selectedArea !== 'all' && (
            <Badge variant="secondary">{EVENT_AREAS.find(a => a.id === selectedArea)?.label}</Badge>
          )}
          {selectedModality && selectedModality !== 'all' && (
            <Badge variant="secondary">{selectedModality}</Badge>
          )}
          {selectedPrice && selectedPrice !== 'all' && (
            <Badge variant="secondary">{selectedPrice === 'free' ? 'Gratuito' : 'Pago'}</Badge>
          )}
          {selectedSubcategory && selectedSubcategory !== 'all' && (
            <Badge variant="secondary">{getSubcategoryLabel(selectedSubcategory)}</Badge>
          )}
        </div>
      )}
    </div>
  );
}
