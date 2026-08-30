import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Bell, CheckCircle, Calendar, Award, UserPlus, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  related_id: string | null;
  read: boolean;
  created_at: string;
}

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
}

const getIcon = (type: string) => {
  switch (type) {
    case 'registration_confirmed':
      return <Calendar className="h-5 w-5 text-primary" />;
    case 'certificate_ready':
      return <Award className="h-5 w-5 text-amber-500" />;
    case 'new_follower':
      return <UserPlus className="h-5 w-5 text-blue-500" />;
    case 'event_reminder':
      return <Bell className="h-5 w-5 text-orange-500" />;
    case 'new_group_event':
      return <Calendar className="h-5 w-5 text-primary" />;
    case 'group_member_added':
      return <Users className="h-5 w-5 text-emerald-500" />;
    default:
      return <Bell className="h-5 w-5 text-muted-foreground" />;
  }
};

const getLink = (type: string, relatedId: string | null) => {
  if (!relatedId) return null;
  
  switch (type) {
    case 'registration_confirmed':
    case 'new_group_event':
      return `/evento/${relatedId}`;
    case 'certificate_ready':
      return `/certificado/${relatedId}`;
    case 'group_member_added':
      return `/grupo/${relatedId}`;
    default:
      return null;
  }
};

export function NotificationItem({ notification, onMarkAsRead }: NotificationItemProps) {
  const navigate = useNavigate();
  
  const handleClick = () => {
    if (!notification.read) {
      onMarkAsRead(notification.id);
    }
    
    const link = getLink(notification.type, notification.related_id);
    if (link) {
      navigate(link);
    }
  };

  const timeAgo = formatDistanceToNow(new Date(notification.created_at), {
    addSuffix: true,
    locale: ptBR,
  });

  return (
    <button
      onClick={handleClick}
      className={cn(
        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50',
        !notification.read && 'bg-primary/5'
      )}
    >
      <div className="flex-shrink-0 mt-0.5">
        {getIcon(notification.type)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn(
            'text-sm',
            !notification.read && 'font-semibold'
          )}>
            {notification.title}
          </p>
          {!notification.read && (
            <span className="flex-shrink-0 h-2 w-2 rounded-full bg-primary" />
          )}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
          {notification.message}
        </p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          {timeAgo}
        </p>
      </div>
    </button>
  );
}
