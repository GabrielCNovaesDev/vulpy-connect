import { Award, Users, GraduationCap, Building } from 'lucide-react';

const stats = [
  { icon: Award, value: '+500', label: 'Certificados Emitidos' },
  { icon: Building, value: '+40', label: 'Grupos de Estudo Ativos' },
  { icon: GraduationCap, value: '+2.000', label: 'Alunos Capacitados' },
  { icon: Users, value: '+150', label: 'Eventos Realizados' },
];

export function ImpactCounter() {
  return (
    <section className="py-12 bg-primary text-primary-foreground">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <stat.icon className="h-6 w-6" />
              </div>
              <p className="text-3xl md:text-4xl font-bold mb-1">{stat.value}</p>
              <p className="text-sm text-primary-foreground/80">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
