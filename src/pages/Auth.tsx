import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { COURSES, EVENT_AREAS, UserType } from '@/lib/constants';
import { GraduationCap, Users, Gift } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const REFERRAL_STORAGE_KEY = 'vulpy_pending_referral';

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
});

const signupSchema = z.object({
  fullName: z.string().min(2, 'Nome muito curto'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo de 6 caracteres'),
  userType: z.enum(['student', 'study_group']),
  groupName: z.string().optional(),
  groupArea: z.string().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;
type SignupForm = z.infer<typeof signupSchema>;

export default function Auth() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'login');
  const [loading, setLoading] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Capture ?ref=CODE on mount and persist
  useEffect(() => {
    const refFromUrl = searchParams.get('ref');
    if (refFromUrl) {
      const cleaned = refFromUrl.trim().toLowerCase().slice(0, 32);
      if (cleaned) {
        sessionStorage.setItem(REFERRAL_STORAGE_KEY, cleaned);
        setReferralCode(cleaned);
        setActiveTab('signup');
        return;
      }
    }
    const stored = sessionStorage.getItem(REFERRAL_STORAGE_KEY);
    if (stored) setReferralCode(stored);
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const signupForm = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      userType: 'student',
    },
  });

  const userType = signupForm.watch('userType');

  const onLogin = async (data: LoginForm) => {
    setLoading(true);
    const { error } = await signIn(data.email, data.password);
    setLoading(false);

    if (error) {
      toast({
        title: 'Erro ao entrar',
        description: error.message === 'Invalid login credentials' 
          ? 'Email ou senha incorretos'
          : error.message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Bem-vindo de volta!',
        description: 'Login realizado com sucesso.',
      });
      navigate('/');
    }
  };

  const onSignup = async (data: SignupForm) => {
    if (data.userType === 'study_group' && (!data.groupName || !data.groupArea)) {
      toast({
        title: 'Dados incompletos',
        description: 'Preencha o nome e área do grupo.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    const { error, data: signUpResult } = await signUp(
      data.email,
      data.password,
      data.fullName,
      data.userType as UserType,
      data.groupName,
      data.groupArea
    );
    setLoading(false);

    if (error) {
      toast({
        title: 'Erro ao criar conta',
        description: error.message.includes('already registered')
          ? 'Este email já está cadastrado'
          : error.message,
        variant: 'destructive',
      });
    } else {
      // Process referral if present (only for student signups)
      const pendingRef = sessionStorage.getItem(REFERRAL_STORAGE_KEY);
      const newUserId = (signUpResult as any)?.user?.id;
      if (pendingRef && newUserId && data.userType === 'student') {
        try {
          const { data: referrer } = await (supabase.from('profiles') as any)
            .select('id')
            .eq('referral_code', pendingRef)
            .maybeSingle();

          if (referrer?.id && referrer.id !== newUserId) {
            const { error: refError } = await (supabase.from('referrals') as any).insert({
              referrer_id: referrer.id,
              referred_id: newUserId,
            });
            if (!refError) {
              await supabase.rpc('add_user_xp', {
                p_user_id: referrer.id,
                p_xp_amount: 200,
                p_source_type: 'referral',
                p_source_id: newUserId,
                p_description: 'Indicação de novo usuário',
              });
              await (supabase.from('referrals') as any)
                .update({ xp_rewarded: true })
                .eq('referrer_id', referrer.id)
                .eq('referred_id', newUserId);
            }
          }
        } catch (err) {
          console.error('Failed to process referral', err);
        } finally {
          sessionStorage.removeItem(REFERRAL_STORAGE_KEY);
        }
      }

      toast({
        title: 'Conta criada!',
        description: 'Você já pode começar a usar a plataforma.',
      });
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:flex-1 gradient-hero items-center justify-center p-12">
        <div className="max-w-md text-center">
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center">
              <span className="text-5xl">🦊</span>
            </div>
          </div>
          <h1 className="text-4xl font-display font-bold text-white mb-4">
            Vulpy
          </h1>
          <p className="text-xl text-white/80 mb-8">
            O ecossistema que conecta estudantes universitários aos melhores grupos de estudo
          </p>
          <div className="grid grid-cols-2 gap-4 text-left">
            {[
              { icon: '📚', text: 'Eventos acadêmicos' },
              { icon: '🎓', text: 'Certificados validados' },
              { icon: '👥', text: 'Comunidade ativa' },
              { icon: '💡', text: 'Conhecimento prático' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <span className="text-2xl">{item.icon}</span>
                <span className="text-white/90 text-sm font-medium">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - Forms */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <Logo size="lg" />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Criar Conta</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card className="border-border/50 shadow-lg">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-display">Bem-vindo de volta!</CardTitle>
                  <CardDescription>Entre com sua conta para continuar</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="seu@email.com"
                        {...loginForm.register('email')}
                      />
                      {loginForm.formState.errors.email && (
                        <p className="text-sm text-destructive">{loginForm.formState.errors.email.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password">Senha</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        {...loginForm.register('password')}
                      />
                      {loginForm.formState.errors.password && (
                        <p className="text-sm text-destructive">{loginForm.formState.errors.password.message}</p>
                      )}
                    </div>
                    <Button type="submit" className="w-full gradient-primary h-11" disabled={loading}>
                      {loading ? 'Entrando...' : 'Entrar'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="signup">
              <Card className="border-border/50 shadow-lg">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-display">Crie sua conta</CardTitle>
                  <CardDescription>Junte-se à comunidade Vulpy</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={signupForm.handleSubmit(onSignup)} className="space-y-4">
                    <div className="space-y-3">
                      <Label>Tipo de conta</Label>
                      <RadioGroup
                        value={userType}
                        onValueChange={(v) => signupForm.setValue('userType', v as 'student' | 'study_group')}
                        className="grid grid-cols-2 gap-4"
                      >
                        <Label
                          htmlFor="student"
                          className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                            userType === 'student'
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <RadioGroupItem value="student" id="student" className="sr-only" />
                          <GraduationCap className="h-8 w-8 mb-2 text-primary" />
                          <span className="font-medium">Estudante</span>
                          <span className="text-xs text-muted-foreground mt-1">Participe de eventos</span>
                        </Label>
                        <Label
                          htmlFor="study_group"
                          className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                            userType === 'study_group'
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <RadioGroupItem value="study_group" id="study_group" className="sr-only" />
                          <Users className="h-8 w-8 mb-2 text-primary" />
                          <span className="font-medium">Grupo</span>
                          <span className="text-xs text-muted-foreground mt-1">Organize eventos</span>
                        </Label>
                      </RadioGroup>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fullName">Nome completo</Label>
                      <Input
                        id="fullName"
                        placeholder="Seu nome"
                        {...signupForm.register('fullName')}
                      />
                      {signupForm.formState.errors.fullName && (
                        <p className="text-sm text-destructive">{signupForm.formState.errors.fullName.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="seu@email.com"
                        {...signupForm.register('email')}
                      />
                      {signupForm.formState.errors.email && (
                        <p className="text-sm text-destructive">{signupForm.formState.errors.email.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Senha</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        {...signupForm.register('password')}
                      />
                      {signupForm.formState.errors.password && (
                        <p className="text-sm text-destructive">{signupForm.formState.errors.password.message}</p>
                      )}
                    </div>

                    {userType === 'study_group' && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="groupName">Nome do Grupo</Label>
                          <Input
                            id="groupName"
                            placeholder="Ex: Liga Acadêmica de Cardiologia"
                            {...signupForm.register('groupName')}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="groupArea">Área principal</Label>
                          <Select
                            onValueChange={(v) => signupForm.setValue('groupArea', v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione a área" />
                            </SelectTrigger>
                            <SelectContent>
                              {COURSES.map((course) => (
                                <SelectItem key={course.id} value={course.id}>
                                  {course.icon} {course.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                    <Button type="submit" className="w-full gradient-primary h-11" disabled={loading}>
                      {loading ? 'Criando conta...' : 'Criar conta'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
