import { Link, useLocation } from 'react-router-dom';
import { Home, Search, LayoutDashboard, Award, User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

export function MobileNav() {
  const location = useLocation();
  const { user, profile } = useAuth();

  const studentItems = [
    { href: '/', icon: Home, label: 'Início' },
    { href: '/eventos', icon: Search, label: 'Eventos' },
    { href: '/grupos', icon: Users, label: 'Grupos' },
    { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/perfil', icon: User, label: 'Perfil' },
  ];

  const groupItems = [
    { href: '/', icon: Home, label: 'Início' },
    { href: '/eventos', icon: Search, label: 'Eventos' },
    { href: '/grupos', icon: Users, label: 'Grupos' },
    { href: '/grupo/dashboard', icon: LayoutDashboard, label: 'Painel' },
    { href: '/perfil', icon: User, label: 'Perfil' },
  ];

  const publicItems = [
    { href: '/', icon: Home, label: 'Início' },
    { href: '/eventos', icon: Search, label: 'Eventos' },
    { href: '/grupos', icon: Users, label: 'Grupos' },
    { href: '/auth', icon: User, label: 'Entrar' },
  ];

  const items = !user 
    ? publicItems 
    : profile?.user_type === 'study_group' 
      ? groupItems 
      : studentItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden glass-card border-t border-border/50">
      <div className="flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors',
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
