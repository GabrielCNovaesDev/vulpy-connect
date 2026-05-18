import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, User, LayoutDashboard, Award, Trophy, Sparkles, Users } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { useUserXP } from '@/hooks/useUserXP';

export function Header() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { xp } = useUserXP();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="sticky top-0 z-50 glass-card border-b border-border/50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center">
          <Logo size="sm" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/eventos"
            className="px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            Descobrir Eventos
          </Link>
          <Link
            to="/grupos"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <Users className="h-4 w-4" />
            Explorar Grupos
          </Link>
          {user && profile?.user_type === 'student' && (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              Meu Dashboard
            </Link>
          )}
          {user && profile?.user_type === 'study_group' && (
            <Link
              to="/grupo/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              Painel do Grupo
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-4">
          <ThemeToggle />
          {user && profile ? (
            <>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 px-2 rounded-full flex items-center gap-2">
                    <Avatar className="h-9 w-9 border-2 border-primary/20">
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary text-primary-foreground font-medium">
                        {getInitials(profile.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    {profile.user_type === 'student' && (
                      <span className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                        <Sparkles className="h-3 w-3 text-primary" />
                        <span className="text-xs font-bold text-primary">Nv {xp.level}</span>
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium">{profile.full_name}</p>
                  <p className="text-xs text-muted-foreground">{profile.email}</p>
                </div>
                <DropdownMenuSeparator />
                {profile.user_type === 'student' ? (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Meu Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/dashboard/certificados')}>
                      <Award className="mr-2 h-4 w-4" />
                      Meus Certificados
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/conquistas')}>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Conquistas
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/ranking')}>
                      <Trophy className="mr-2 h-4 w-4" />
                      Ranking
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem onClick={() => navigate('/grupo/dashboard')}>
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Painel do Grupo
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate('/perfil')}>
                  <User className="mr-2 h-4 w-4" />
                  Meu Perfil
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden md:inline-flex">
                <Link to="/auth">Entrar</Link>
              </Button>
              <Button asChild className="gradient-primary hidden md:inline-flex">
                <Link to="/auth?tab=signup">Criar Conta</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
