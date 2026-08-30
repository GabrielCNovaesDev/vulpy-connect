import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { XPProgressBar } from '@/components/gamification/XPProgressBar';
import { AchievementCard } from '@/components/gamification/AchievementCard';
import { CurriculumExport } from '@/components/student/CurriculumExport';
import { MyGroupsList } from '@/components/groups/MyGroupsList';
import { getLevelProgress, getLevelTitle } from '@/lib/gamification';
import { COURSES } from '@/lib/constants';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Award,
  Sparkles,
  Clock,
  ExternalLink,
  Linkedin,
  Github,
  GraduationCap,
  UserX,
  ShieldCheck,
  Flame,
} from 'lucide-react';

interface PortfolioProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  main_course: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
}

interface PortfolioCertificate {
  id: string;
  validation_id: string;
  issued_at: string;
  events: {
    title: string;
    area: string;
    workload_hours: number;
    study_groups: { name: string } | null;
  } | null;
}

interface PortfolioAchievement {
  earned_at: string;
  achievements: {
    id: string;
    name: string;
    description: string;
    icon: string;
    xp_reward: number;
    category: string;
    criteria: any;
  } | null;
}

const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

const courseLabel = (id?: string | null) =>
  id ? COURSES.find((c) => c.id === id)?.label || id : null;

export default function StudentPortfolio() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<PortfolioProfile | null>(null);
  const [xpData, setXpData] = useState<{ total_xp: number; level: number; current_streak: number } | null>(null);
  const [certificates, setCertificates] = useState<PortfolioCertificate[]>([]);
  const [achievements, setAchievements] = useState<PortfolioAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const isOwner = !!user && user.id === userId;

  useEffect(() => {
    if (userId) loadPortfolio(userId);
  }, [userId]);

  const loadPortfolio = async (uid: string) => {
    setLoading(true);

    const { data: prof } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, main_course, bio, linkedin_url, github_url' as any)
      .eq('id', uid)
      .maybeSingle();

    if (!prof) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const profileData = prof as any as PortfolioProfile;
    setProfile(profileData);
    document.title = `Portfólio de ${profileData.full_name} — Vulpy Connect`;

    const [{ data: xp }, { data: certs }, { data: achs }] = await Promise.all([
      supabase
        .from('user_xp')
        .select('total_xp, level, current_streak' as any)
        .eq('user_id', uid)
        .maybeSingle(),
      supabase
        .from('certificates')
        .select(
          'id, issued_at, validation_id, events(title, area, workload_hours, study_groups(name))'
        )
        .eq('user_id', uid)
        .order('issued_at', { ascending: false })
        .limit(20),
      supabase
        .from('user_achievements')
        .select('earned_at, achievements(id, name, description, icon, xp_reward, category, criteria)')
        .eq('user_id', uid)
        .order('earned_at', { ascending: false }),
    ]);

    setXpData((xp as any) || { total_xp: 0, level: 1, current_streak: 0 });
    setCertificates((certs as any) || []);
    setAchievements((achs as any) || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Skeleton className="h-48 w-full rounded-xl mb-6" />
        <div className="grid gap-4 md:grid-cols-3 mb-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md">
        <Card className="border-border/50">
          <CardContent className="p-8 text-center">
            <UserX className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-xl font-bold mb-2">Aluno não encontrado</h1>
            <p className="text-muted-foreground mb-4">
              Este portfólio não existe ou foi removido.
            </p>
            <Button asChild>
              <Link to="/">Voltar para o início</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalHours = certificates.reduce(
    (acc, c) => acc + (c.events?.workload_hours || 0),
    0
  );
  const progress = getLevelProgress(xpData?.total_xp || 0);

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Hero */}
      <Card className="mb-6 border-border/50 overflow-hidden">
        <div className="gradient-hero h-24" />
        <CardContent className="p-6 -mt-12">
          <div className="flex flex-col md:flex-row gap-4 md:items-end">
            <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                {getInitials(profile.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-display font-bold">
                {profile.full_name}
              </h1>
              {courseLabel(profile.main_course) && (
                <p className="text-muted-foreground flex items-center gap-1.5 mt-1">
                  <GraduationCap className="h-4 w-4" />
                  {courseLabel(profile.main_course)}
                </p>
              )}
              {profile.bio && (
                <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
                  {profile.bio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <Badge className="bg-primary/10 text-primary border-primary/20" variant="outline">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Nível {xpData?.level || 1} — {getLevelTitle(xpData?.level || 1)}
                </Badge>
                {profile.linkedin_url && (
                  <a
                    href={profile.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-muted hover:bg-muted/70 text-sm transition-colors"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                )}
                {profile.github_url && (
                  <a
                    href={profile.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-muted hover:bg-muted/70 text-sm transition-colors"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                )}
              </div>
            </div>
            {isOwner && certificates.length > 0 && (
              <div className="md:self-start">
                <CurriculumExport
                  profile={{
                    full_name: profile.full_name,
                    main_course: profile.main_course,
                    bio: profile.bio,
                    linkedin_url: profile.linkedin_url,
                    github_url: profile.github_url,
                  }}
                  certificates={certificates.map((c) => ({
                    issued_at: c.issued_at,
                    events: c.events
                      ? {
                          title: c.events.title,
                          area: c.events.area,
                          workload_hours: c.events.workload_hours,
                        }
                      : null,
                  }))}
                  userXP={{
                    total_xp: xpData?.total_xp || 0,
                    level: xpData?.level || 1,
                  }}
                  totalHours={totalHours}
                  size="sm"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6 text-center">
            <Award className="h-6 w-6 text-success mx-auto mb-1" />
            <p className="text-2xl md:text-3xl font-bold">{certificates.length}</p>
            <p className="text-xs md:text-sm text-muted-foreground">Certificados</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6 text-center">
            <Clock className="h-6 w-6 text-primary mx-auto mb-1" />
            <p className="text-2xl md:text-3xl font-bold">{totalHours}h</p>
            <p className="text-xs md:text-sm text-muted-foreground">Horas acumuladas</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6 text-center">
            <Sparkles className="h-6 w-6 text-primary mx-auto mb-1" />
            <p className="text-2xl md:text-3xl font-bold">{achievements.length}</p>
            <p className="text-xs md:text-sm text-muted-foreground">Conquistas</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4 md:p-6 text-center">
            <Flame className={`h-6 w-6 text-amber-500 mx-auto mb-1 ${(xpData?.current_streak || 0) > 0 ? 'fill-amber-500' : ''}`} />
            <p className="text-2xl md:text-3xl font-bold">{xpData?.current_streak || 0}</p>
            <p className="text-xs md:text-sm text-muted-foreground">
              {(xpData?.current_streak || 0) === 1 ? 'semana de streak' : 'semanas de streak'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      <Card className="mb-6 border-border/50 bg-gradient-to-br from-primary/5 to-success/5">
        <CardContent className="p-6">
          <XPProgressBar
            totalXp={xpData?.total_xp || 0}
            level={xpData?.level || 1}
            percent={progress.percent}
            xpToNextLevel={progress.xpToNextLevel}
            xpInLevel={progress.xpInLevel}
            xpNeededForLevel={progress.xpNeededForLevel}
          />
        </CardContent>
      </Card>

      {/* Study groups */}
      {userId && (
        <section className="mb-8">
          <MyGroupsList
            userId={userId}
            title="Grupos de estudo"
            emptyMessage="Este estudante ainda não faz parte de nenhum grupo."
          />
        </section>
      )}

      {/* Certificates */}
      <section className="mb-8">
        <h2 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-success" />
          Certificados
        </h2>
        {certificates.length === 0 ? (
          <Card className="border-border/50">
            <CardContent className="py-10 text-center text-muted-foreground">
              Nenhum certificado emitido ainda.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {certificates.map((cert) => (
              <Card
                key={cert.id}
                className="border-border/50 overflow-hidden hover:shadow-md transition-shadow"
              >
                <CardHeader className="bg-gradient-to-r from-primary/10 to-success/10 pb-3">
                  <div className="flex items-start justify-between">
                    <Award className="h-7 w-7 text-success" />
                    <Badge className="bg-success text-success-foreground">
                      {cert.events?.workload_hours || 0}h
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <h3 className="font-semibold mb-1 line-clamp-2">
                    {cert.events?.title || 'Evento'}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-1">
                    {cert.events?.study_groups?.name || ''}
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">
                    {cert.events?.area} • Emitido em{' '}
                    {format(new Date(cert.issued_at), "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground font-mono truncate">
                      {cert.validation_id}
                    </span>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/validar?id=${cert.validation_id}`}>
                        <ShieldCheck className="h-4 w-4 mr-1" />
                        Validar
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Achievements */}
      <section>
        <h2 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Conquistas desbloqueadas
        </h2>
        {achievements.length === 0 ? (
          <Card className="border-border/50">
            <CardContent className="py-10 text-center text-muted-foreground">
              Nenhuma conquista desbloqueada ainda.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((ua, i) =>
              ua.achievements ? (
                <AchievementCard
                  key={ua.achievements.id + i}
                  achievement={ua.achievements as any}
                  unlocked={true}
                  earnedAt={ua.earned_at}
                />
              ) : null
            )}
          </div>
        )}
      </section>
    </div>
  );
}
