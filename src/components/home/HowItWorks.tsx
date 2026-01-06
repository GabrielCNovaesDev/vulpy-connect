import { GraduationCap, CalendarCheck, Award, ArrowRight } from 'lucide-react';

const steps = [
  {
    step: 1,
    icon: GraduationCap,
    title: 'Escolha seu Curso',
    description: 'Selecione sua área de interesse e encontre eventos relevantes para sua formação.',
  },
  {
    step: 2,
    icon: CalendarCheck,
    title: 'Inscreva-se em Eventos',
    description: 'Participe de workshops, aulas e seminários organizados por grupos de estudo.',
  },
  {
    step: 3,
    icon: Award,
    title: 'Receba Certificados',
    description: 'Turbine seu currículo com certificados validados e horas complementares.',
  },
];

export function HowItWorks() {
  return (
    <section className="py-20 bg-muted/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-display font-bold mb-3">Como Funciona</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Em apenas 3 passos, você está pronto para acumular horas complementares
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connection lines (hidden on mobile) */}
          <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-border" />
          
          {steps.map((item, index) => (
            <div key={item.step} className="relative">
              {/* Arrow between steps */}
              {index < steps.length - 1 && (
                <div className="hidden md:flex absolute top-16 -right-4 z-10">
                  <ArrowRight className="h-5 w-5 text-primary" />
                </div>
              )}
              
              <div className="flex flex-col items-center text-center">
                {/* Step number */}
                <div className="relative mb-6">
                  <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center">
                    <item.icon className="h-10 w-10 text-primary" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    {item.step}
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
