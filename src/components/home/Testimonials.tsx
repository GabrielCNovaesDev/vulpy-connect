import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Quote, Star } from 'lucide-react';

const testimonials = [
  {
    id: 1,
    name: 'Dra. Marina Costa',
    role: 'Líder da Liga de Cardiologia USP',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&h=100&fit=crop&crop=faces',
    text: 'A Vulpy revolucionou a forma como gerenciamos nossos eventos. Antes gastávamos horas com inscrições manuais, agora tudo é automático!',
    rating: 5,
  },
  {
    id: 2,
    name: 'Pedro Henrique',
    role: 'Estudante de Medicina - 6º período',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces',
    text: 'Consegui todas as minhas horas complementares em um semestre! Os certificados são aceitos pela minha universidade sem nenhum problema.',
    rating: 5,
  },
  {
    id: 3,
    name: 'Prof. Ricardo Almeida',
    role: 'Coordenador do Núcleo de Direito UFMG',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=faces',
    text: 'A plataforma trouxe mais visibilidade para nosso grupo. Temos participantes de todo o Brasil nos nossos eventos online.',
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-display font-bold mb-3">O que Dizem sobre a Vulpy</h2>
          <p className="text-muted-foreground">Depoimentos de quem já usa a plataforma</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial) => (
            <Card key={testimonial.id} className="border-border/50 relative">
              <CardContent className="pt-8 pb-6">
                <Quote className="absolute top-4 right-4 h-8 w-8 text-primary/10" />
                
                <div className="flex mb-3">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                
                <p className="text-muted-foreground mb-6 italic">"{testimonial.text}"</p>
                
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={testimonial.avatar} />
                    <AvatarFallback>{testimonial.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-sm">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
