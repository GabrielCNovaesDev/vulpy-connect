import { Seo } from '@/components/seo/Seo';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CourseSelector } from '@/components/onboarding/CourseSelector';
import { EventCard } from '@/components/events/EventCard';
import { ImpactCounter } from '@/components/home/ImpactCounter';
import { TrendingEvents } from '@/components/home/TrendingEvents';
import { VerifiedGroups } from '@/components/home/VerifiedGroups';
import { HowItWorks } from '@/components/home/HowItWorks';
import { Testimonials } from '@/components/home/Testimonials';
import { Footer } from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowRight, Sparkles } from 'lucide-react';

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
      <Seo
        title="Vulpy — Grupos de Estudo Universitários e Certificados"
        description="Conecte-se a grupos de estudo universitários, participe de eventos e workshops acadêmicos e receba certificados validados para o seu currículo."
        path="/"
      />
      <CourseSelector open={showCourseSelector} onSelect={handleCourseSelect} />

      {/* Hero */}
      <section className="gradient-hero text-primary-foreground py-20 md:py-32">
        <div className="container mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-primary-foreground/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
            <Sparkles className="h-4 w-4" /><span className="text-sm font-medium">Plataforma para grupos de estudo</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 max-w-3xl mx-auto">Conecte-se aos melhores <span className="text-success">grupos de estudo</span> universitários</h1>
          <p className="text-xl text-primary-foreground/80 mb-8 max-w-2xl mx-auto">Participe de eventos, aulas e workshops. Receba certificados validados para seu currículo.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-background text-primary hover:bg-background/90 h-12 px-8 font-semibold"><Link to="/eventos">Descobrir Eventos <ArrowRight className="h-5 w-5 ml-2" /></Link></Button>
            {!user && <Button asChild size="lg" className="bg-background text-primary hover:bg-background/90 h-12 px-8 font-semibold"><Link to="/auth?tab=signup">Criar Conta Grátis</Link></Button>}
          </div>
        </div>
      </section>

      {/* Impact Counter */}
      <ImpactCounter />

      {/* Trending Events */}
      <TrendingEvents />

      {/* How It Works */}
      <HowItWorks />

      {/* Verified Groups */}
      <VerifiedGroups />

      {/* Featured Events */}
      {featuredEvents.length > 0 && (
        <section className="py-20 bg-muted/50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
              <h2 className="text-2xl md:text-3xl font-display font-bold">Próximos Eventos</h2>
              <Button variant="ghost" asChild><Link to="/eventos">Ver todos <ArrowRight className="h-4 w-4 ml-1" /></Link></Button>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {featuredEvents.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials */}
      <Testimonials />

      {/* CTA */}
      {!user && (
        <section className="py-20 bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-display font-bold mb-4">Pronto para começar?</h2>
            <p className="text-xl opacity-90 mb-8">Junte-se a milhares de estudantes na Vulpy</p>
            <Button asChild size="lg" className="bg-background text-primary hover:bg-background/90 h-12 px-8"><Link to="/auth?tab=signup">Criar Conta Grátis</Link></Button>
          </div>
        </section>
      )}

      {/* Footer */}
      <Footer />
    </div>
  );
}
