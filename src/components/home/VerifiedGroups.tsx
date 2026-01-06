import { BadgeCheck } from 'lucide-react';

const verifiedGroups = [
  { name: 'Liga de Cardiologia USP', logo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop&crop=faces' },
  { name: 'Núcleo de Direito UFMG', logo: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=100&h=100&fit=crop' },
  { name: 'GE Engenharia UNICAMP', logo: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=100&h=100&fit=crop' },
  { name: 'Liga de Economia FGV', logo: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=100&h=100&fit=crop' },
  { name: 'Centro de Psicologia PUC', logo: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=100&h=100&fit=crop&crop=faces' },
  { name: 'Liga de Odontologia UFRJ', logo: 'https://images.unsplash.com/photo-1609840114035-3c981b782dfe?w=100&h=100&fit=crop' },
];

export function VerifiedGroups() {
  return (
    <section className="py-16 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-success/10 text-success px-4 py-2 rounded-full mb-4">
            <BadgeCheck className="h-4 w-4" />
            <span className="text-sm font-medium">Grupos Verificados</span>
          </div>
          <h2 className="text-2xl font-display font-bold mb-2">Grupos de Universidades Renomadas</h2>
          <p className="text-muted-foreground">Confie em grupos que já impactaram milhares de estudantes</p>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
          {verifiedGroups.map((group) => (
            <div
              key={group.name}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div className="relative">
                <img
                  src={group.logo}
                  alt={group.name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-border group-hover:border-primary transition-colors grayscale group-hover:grayscale-0"
                />
                <BadgeCheck className="absolute -bottom-1 -right-1 h-5 w-5 text-success bg-background rounded-full" />
              </div>
              <p className="text-xs text-muted-foreground text-center max-w-[100px] group-hover:text-foreground transition-colors">
                {group.name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
