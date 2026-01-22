import { Badge } from '@/components/ui/badge';
import { getSubcategoryLabel } from '@/lib/constants';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SubcategoryBadgesProps {
  subcategories: string[];
  maxVisible?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function SubcategoryBadges({
  subcategories,
  maxVisible = 3,
  size = 'sm',
  className,
}: SubcategoryBadgesProps) {
  if (!subcategories || subcategories.length === 0) {
    return null;
  }

  const visibleSubcategories = subcategories.slice(0, maxVisible);
  const hiddenCount = subcategories.length - maxVisible;
  const hiddenSubcategories = subcategories.slice(maxVisible);

  const badgeClass = size === 'sm' ? 'text-xs py-0 px-1.5' : 'text-sm py-0.5 px-2';

  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {visibleSubcategories.map(id => {
        const label = getSubcategoryLabel(id);
        if (!label) return null;
        
        return (
          <Badge
            key={id}
            variant="outline"
            className={badgeClass}
          >
            {label}
          </Badge>
        );
      })}
      
      {hiddenCount > 0 && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                className={`${badgeClass} cursor-help`}
              >
                +{hiddenCount}
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <div className="space-y-1">
                {hiddenSubcategories.map(id => (
                  <div key={id} className="text-sm">
                    {getSubcategoryLabel(id)}
                  </div>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}
