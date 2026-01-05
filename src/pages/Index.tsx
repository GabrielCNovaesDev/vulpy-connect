import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import { CourseSelector } from '@/components/onboarding/CourseSelector';
import { EventCard } from '@/components/events/EventCard';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowRight, GraduationCap, Award, Users, Sparkles } from 'lucide-react';

export default function Index() {
  const { user, profile } = useAuth();
  const [showCourseSelector, setShowCourseSelector] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [featuredEvents, setFeaturedEvents] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('vulpy_course');
    if (saved) setSelectedCourse(saved);
    else if (!user) setShowCourseSelector(true);
    fetchFeaturedEvents();
  }, [user]);

  useEffect(() => {
    if (profile?.main_course) {
      setSelectedCourse(profile.main_course);
      localStorage.setItem('vulpy_course', profile.main_course);
    }
  }, [profile]);

  const fetchFeaturedEvents = async () => {
    const { data } = await supabase.from('events').select('*, study_groups(name, logo_url)').in('status', ['published', 'ongoing']).gte('event_date', new Date().toISOString()).order('event_date', { ascending: true }).limit(3);
    if (data) setFeaturedEvents(data);
  };

  const handleCourseSelect = (courseId: string) => {
    setSelectedCourse(courseId);
    localStorage.setItem('vulpy_course', courseId);
    setShowCourseSelector(false);
  };

  return (
    <div className="min-h-screen">
      <CourseSelector open={showCourseSelector} onSelect={handleCourseSelect} />

      {/* Hero */}
      <section className="gradient-hero text-white py-20 md:py-32">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
            <Sparkles className="h-4 w-4" /><span className="text-sm font-medium">Plataforma para grupos de estudo</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 max-w-3xl mx-auto">Conecte-se aos melhores <span className="text-vulpy-emerald">grupos de estudo</span> universitários</h1>
          <p className="text-xl text-white/80 mb-8 max-w-2xl mx-auto">Participe de eventos, aulas e workshops. Receba certificados validados para seu currículo.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 h-12 px-8 font-semibold"><Link to="/eventos">Descobrir Eventos <ArrowRight className="h-5 w-5 ml-2" /></Link></Button>
            {!user && <Button asChild size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10 h-12 px-8"><Link to="/auth?tab=signup">Criar Conta Grátis</Link></Button>}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-display font-bold text-center mb-12">Por que usar a Vulpy?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: GraduationCap, title: 'Eventos Acadêmicos', desc: 'Workshops, aulas e seminários organizados por grupos de estudo universitários.' },
              { icon: Award, title: 'Certificados Validados', desc: 'Receba certificados com código de validação para comprovar sua participação.' },
              { icon: Users, title: 'Comunidade Ativa', desc: 'Conecte-se com outros estudantes e grupos da sua área de interesse.' },
            ].map((f) => (
              <div key={f.title} className="text-center p-6 rounded-2xl bg-card border border-border/50 hover:shadow-lg transition-shadow">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4"><f.icon className="h-8 w-8 text-primary" /></div>
                <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Events */}
      {featuredEvents.length > 0 && (
        <section className="py-20 bg-muted/50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-display font-bold">Próximos Eventos</h2>
              <Button variant="ghost" asChild><Link to="/eventos">Ver todos <ArrowRight className="h-4 w-4 ml-1" /></Link></Button>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {featuredEvents.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      {!user && (
        <section className="py-20 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-display font-bold mb-4">Pronto para começar?</h2>
            <p className="text-xl opacity-90 mb-8">Junte-se a milhares de estudantes na Vulpy</p>
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 h-12 px-8"><Link to="/auth?tab=signup">Criar Conta Grátis</Link></Button>
          </div>
        </section>
      )}
    </div>
  );
}
