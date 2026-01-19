import { Linkedin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LinkedInShareButtonProps {
  url: string;
  title?: string;
  summary?: string;
  className?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  children?: React.ReactNode;
}

export function LinkedInShareButton({
  url,
  title,
  summary,
  className,
  variant = 'outline',
  size = 'default',
  children,
}: LinkedInShareButtonProps) {
  const handleShare = () => {
    // LinkedIn sharing URL
    const shareUrl = new URL('https://www.linkedin.com/sharing/share-offsite/');
    shareUrl.searchParams.set('url', url);
    
    window.open(shareUrl.toString(), '_blank', 'width=600,height=600');
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleShare}
      className={cn(
        'gap-2',
        variant === 'default' && 'bg-[#0A66C2] hover:bg-[#004182] text-white',
        className
      )}
    >
      <Linkedin className="h-4 w-4" />
      {children || 'Compartilhar no LinkedIn'}
    </Button>
  );
}
