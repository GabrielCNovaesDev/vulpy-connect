import { cn } from '@/lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function Logo({ size = 'md', showText = true, className }: LogoProps) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  const textSizeClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className={cn(
        'gradient-primary rounded-xl flex items-center justify-center shadow-glow',
        sizeClasses[size]
      )}>
        <span className="text-primary-foreground font-display font-bold">
          {size === 'lg' ? '🦊' : 'V'}
        </span>
      </div>
      {showText && (
        <span className={cn(
          'font-display font-bold text-foreground',
          textSizeClasses[size]
        )}>
          Vulpy
        </span>
      )}
    </div>
  );
}
