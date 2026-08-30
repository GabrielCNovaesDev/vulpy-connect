import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, Calendar, MapPin, Video, Clock, DollarSign, BookTemplate, ImagePlus, X, HelpCircle, Plus } from 'lucide-react';
import { EVENT_AREAS, MAX_SUBCATEGORIES } from '@/lib/constants';
import { SubcategorySelector } from '@/components/events/SubcategorySelector';
import { TemplatePickerDialog, type EventTemplate } from '@/components/events/TemplatePickerDialog';

const eventSchema = z.object({
  title: z.string().min(5, 'Título muito curto'),
  description: z.string().min(20, 'Descrição muito curta'),
  area: z.string().min(1, 'Selecione uma área'),
  tags: z.array(z.string()).max(MAX_SUBCATEGORIES, `Máximo de ${MAX_SUBCATEGORIES} subcategorias`),
  modality: z.enum(['online', 'presencial', 'hibrido']),
  event_date: z.string().min(1, 'Data obrigatória'),
  event_time: z.string().min(1, 'Horário obrigatório'),
  location: z.string().optional(),
  transmission_link: z.string().optional(),
  workload_hours: z.coerce.number().min(1, 'Mínimo 1 hora'),
  price: z.coerce.number().min(0, 'Preço inválido'),
  max_participants: z.coerce.number().optional(),
  cover_image_url: z.string().optional(),
  visibility: z.enum(['public', 'internal']).default('public'),
  follower_discount: z.coerce.number().min(0).max(100).optional(),
}).refine((data) => {
  const eventDateTime = new Date(`${data.event_date}T${data.event_time}`);
  return eventDateTime > new Date();
}, {
  message: 'A data e hora do evento devem ser no futuro',
  path: ['event_date'],
}).superRefine((data, ctx) => {
  const link = data.transmission_link?.trim();
  if ((data.modality === 'online' || data.modality === 'hibrido')) {
    if (!link) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Link de transmissão é obrigatório para eventos online',
        path: ['transmission_link'],
      });
    } else if (!/^https?:\/\/.+/i.test(link)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Informe um link válido (ex.: https://meet.google.com/...)',
        path: ['transmission_link'],
      });
    }
  }
  if ((data.modality === 'presencial' || data.modality === 'hibrido') && !data.location?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Endereço é obrigatório para eventos presenciais',
      path: ['location'],
    });
  }
});

type EventForm = z.infer<typeof eventSchema>;

export default function CreateEvent() {
  const navigate = useNavigate();
  const { eventId } = useParams<{ eventId: string }>();
  const [searchParams] = useSearchParams();
  const templateIdFromUrl = searchParams.get('template');
  const { studyGroup, user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingEvent, setLoadingEvent] = useState(!!eventId);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [faq, setFaq] = useState<{ question: string; answer: string }[]>([]);
  const [originalStatus, setOriginalStatus] = useState<string | null>(null);

  const addFaqItem = () => setFaq((prev) => [...prev, { question: '', answer: '' }]);
  const removeFaqItem = (index: number) =>
    setFaq((prev) => prev.filter((_, i) => i !== index));
  const updateFaqItem = (index: number, field: 'question' | 'answer', value: string) =>
    setFaq((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Arquivo inválido',
        description: 'Selecione apenas arquivos de imagem (PNG, JPG, etc.).',
        variant: 'destructive',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'Imagem muito grande',
        description: 'A imagem deve ter no máximo 5MB.',
        variant: 'destructive',
      });
      e.target.value = '';
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const clearCoverFile = () => {
    setCoverFile(null);
    setCoverPreview(null);
    form.setValue('cover_image_url', '');
  };

  const isEditMode = !!eventId;

  const form = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      modality: 'online',
      workload_hours: 2,
      price: 0,
      tags: [],
      visibility: 'public',
      follower_discount: 0,
    },
  });

  const visibility = form.watch('visibility');
  const followerDiscount = form.watch('follower_discount') || 0;

  const modality = form.watch('modality');
  const selectedArea = form.watch('area');
  const selectedTags = form.watch('tags') || [];

  useEffect(() => {
    if (!eventId) return;

    const fetchEvent = async () => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single();

      if (error || !data) {
        toast({
          title: 'Erro ao carregar evento',
          description: 'Não foi possível carregar os dados do evento.',
          variant: 'destructive',
        });
        navigate('/grupo/dashboard');
        return;
      }

      const eventDate = new Date(data.event_date);
      const dateStr = eventDate.toISOString().split('T')[0];
      const timeStr = eventDate.toTimeString().slice(0, 5);

      // Load follower discount if exists
      const { data: discountRow } = await (supabase as any)
        .from('event_follower_discounts')
        .select('discount_percent')
        .eq('event_id', eventId)
        .maybeSingle();

      form.reset({
        title: data.title,
        description: data.description || '',
        area: data.area,
        tags: data.tags || [],
        modality: data.modality,
        event_date: dateStr,
        event_time: timeStr,
        location: data.location || '',
        transmission_link: data.transmission_link || '',
        workload_hours: data.workload_hours,
        price: Number(data.price),
        max_participants: data.max_participants || undefined,
        cover_image_url: data.cover_image_url || '',
        visibility: (data as any).visibility || 'public',
        follower_discount: discountRow?.discount_percent || 0,
      });

      setOriginalStatus(data.status as string);

      if (data.cover_image_url) setCoverPreview(data.cover_image_url);

      const loadedFaq = (data as any).faq;
      if (Array.isArray(loadedFaq)) {
        setFaq(
          loadedFaq
            .filter((f: any) => f && typeof f === 'object')
            .map((f: any) => ({
              question: String(f.question ?? ''),
              answer: String(f.answer ?? ''),
            })),
        );
      }

      setLoadingEvent(false);
    };

    fetchEvent();
  }, [eventId, form, navigate, toast]);

  const applyTemplate = (tpl: EventTemplate) => {
    form.reset({
      ...form.getValues(),
      title: tpl.title || '',
      description: tpl.description || '',
      area: tpl.area || '',
      tags: tpl.tags || [],
      modality: (tpl.modality as 'online' | 'presencial' | 'hibrido') || 'online',
      workload_hours: Number(tpl.workload_hours) || 2,
      price: Number(tpl.price) || 0,
      max_participants: tpl.max_participants || undefined,
    });
    toast({
      title: 'Template aplicado',
      description: `Os dados do template "${tpl.name}" foram carregados.`,
    });
  };

  // Pre-load template from URL param
  useEffect(() => {
    if (!templateIdFromUrl || isEditMode) return;
    (async () => {
      const { data } = await (supabase as any)
        .from('event_templates')
        .select('*')
        .eq('id', templateIdFromUrl)
        .maybeSingle();
      if (data) applyTemplate(data as EventTemplate);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateIdFromUrl, isEditMode]);

  const onSubmit = async (data: EventForm, publish: boolean) => {
    if (!studyGroup && !isEditMode) return;

    setLoading(true);

    // Upload cover image file if a new one was selected
    let coverImageUrl = data.cover_image_url || null;
    if (coverFile && user) {
      const fileExt = coverFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${user.id}/event-cover-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, coverFile, { upsert: true });

      if (uploadError) {
        setLoading(false);
        toast({
          title: 'Erro ao enviar imagem',
          description: uploadError.message,
          variant: 'destructive',
        });
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);
      coverImageUrl = publicUrl;
    }

    const eventDateTime = new Date(`${data.event_date}T${data.event_time}`);

    const eventData: any = {
      title: data.title,
      description: data.description,
      area: data.area,
      tags: data.tags,
      modality: data.modality,
      event_date: eventDateTime.toISOString(),
      location: data.location,
      transmission_link: data.transmission_link,
      workload_hours: data.workload_hours,
      price: data.price,
      max_participants: data.max_participants || null,
      cover_image_url: coverImageUrl,
      visibility: data.visibility,
      faq: faq
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer),
      status: (publish ? 'published' : 'draft') as 'published' | 'draft',
    };

    let error;
    let savedEventId = eventId as string | undefined;

    if (isEditMode) {
      const result = await supabase
        .from('events')
        .update(eventData)
        .eq('id', eventId);
      error = result.error;
    } else {
      const result = await supabase.from('events').insert([{
        ...eventData,
        study_group_id: studyGroup!.id,
      }]).select('id').single();
      error = result.error;
      savedEventId = result.data?.id;
    }

    // Persist follower discount (only meaningful for public, paid events)
    if (!error && savedEventId && data.visibility === 'public' && data.price > 0) {
      if ((data.follower_discount || 0) > 0) {
        await (supabase as any).from('event_follower_discounts').upsert({
          event_id: savedEventId,
          discount_percent: data.follower_discount,
        });
      } else {
        await (supabase as any).from('event_follower_discounts').delete().eq('event_id', savedEventId);
      }
    }

    setLoading(false);

    if (error) {
      setLoading(false);
      toast({
        title: isEditMode ? 'Erro ao atualizar evento' : 'Erro ao criar evento',
        description: error.message,
        variant: 'destructive',
      });
      return;
    }

    // Save as template if checkbox is checked (only on create, not edit)
    if (!isEditMode && saveAsTemplate && templateName.trim() && studyGroup) {
      const { error: tplError } = await (supabase as any).from('event_templates').insert([{
        study_group_id: studyGroup.id,
        name: templateName.trim(),
        title: data.title,
        description: data.description,
        area: data.area,
        tags: data.tags,
        modality: data.modality,
        workload_hours: data.workload_hours,
        price: data.price,
        max_participants: data.max_participants || null,
      }]);
      if (tplError) {
        toast({
          title: 'Evento salvo, mas falha ao salvar template',
          description: tplError.message,
          variant: 'destructive',
        });
      }
    }

    // Announce the event (email + in-app notifications) the first time it goes live
    if (publish && savedEventId && (!isEditMode || originalStatus !== 'published')) {
      const { error: announceError } = await supabase.functions.invoke(
        'send-event-announcement',
        { body: { eventId: savedEventId } },
      );
      if (announceError) {
        console.error('Falha ao enviar avisos do evento', announceError);
      }
    }

    setLoading(false);
    toast({
      title: publish ? 'Evento publicado!' : 'Rascunho salvo!',
      description: publish
        ? 'Seu evento já está disponível e a equipe e os seguidores foram avisados.'
        : 'Você pode editar e publicar depois.',
    });
    navigate('/grupo/dashboard');
  };

  // Clear subcategories when area changes
  useEffect(() => {
    if (selectedArea && selectedTags.length > 0) {
      // Validate that selected tags are still valid for the new area
      // For now we'll clear them when area changes to avoid mismatched subcategories
      const currentArea = form.getValues('area');
      if (currentArea !== selectedArea) {
        form.setValue('tags', []);
      }
    }
  }, [selectedArea]);

  if (loadingEvent) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Card className="border-border/50">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">Carregando evento...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Button
        variant="ghost"
        className="mb-6"
        onClick={() => navigate(-1)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Voltar
      </Button>

      <Card className="border-border/50">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-2xl font-display">
            {isEditMode ? 'Editar Evento' : 'Criar Novo Evento'}
          </CardTitle>
          {!isEditMode && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowTemplatePicker(true)}
            >
              <BookTemplate className="h-4 w-4 mr-2" />
              Usar Template
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título do Evento *</Label>
                <Input
                  id="title"
                  placeholder="Ex: Workshop de Cardiologia Clínica"
                  {...form.register('title')}
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição *</Label>
                <Textarea
                  id="description"
                  placeholder="Descreva o que os participantes irão aprender..."
                  rows={4}
                  {...form.register('description')}
                />
                {form.formState.errors.description && (
                  <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Área (curso) *</Label>
                <Select 
                  value={selectedArea} 
                  onValueChange={(v) => {
                    form.setValue('area', v);
                    form.setValue('tags', []); // Clear tags when area changes
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o curso" />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_AREAS.map((area) => (
                      <SelectItem key={area.id} value={area.id}>
                        {area.icon} {area.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.area && (
                  <p className="text-sm text-destructive">{form.formState.errors.area.message}</p>
                )}
              </div>

              {/* Subcategory Selector */}
              <SubcategorySelector
                selectedArea={selectedArea || ''}
                selectedSubcategories={selectedTags}
                onSubcategoriesChange={(subcategories) => form.setValue('tags', subcategories)}
                disabled={loading}
              />
              {form.formState.errors.tags && (
                <p className="text-sm text-destructive">{form.formState.errors.tags.message}</p>
              )}
            </div>

            {/* Modality */}
            <div className="space-y-3">
              <Label>Modalidade *</Label>
              <RadioGroup
                value={modality}
                onValueChange={(v) => form.setValue('modality', v as 'online' | 'presencial' | 'hibrido')}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="online" id="online" />
                  <Label htmlFor="online" className="flex items-center gap-1 cursor-pointer">
                    <Video className="h-4 w-4" />
                    Online
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="presencial" id="presencial" />
                  <Label htmlFor="presencial" className="flex items-center gap-1 cursor-pointer">
                    <MapPin className="h-4 w-4" />
                    Presencial
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="hibrido" id="hibrido" />
                  <Label htmlFor="hibrido" className="cursor-pointer">Híbrido</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event_date">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Data *
                </Label>
                <Input
                  id="event_date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  {...form.register('event_date')}
                />
                {form.formState.errors.event_date && (
                  <p className="text-sm text-destructive">{form.formState.errors.event_date.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_time">Horário *</Label>
                <Input
                  id="event_time"
                  type="time"
                  {...form.register('event_time')}
                />
                {form.formState.errors.event_time && (
                  <p className="text-sm text-destructive">{form.formState.errors.event_time.message}</p>
                )}
              </div>
            </div>

            {/* Location */}
            {(modality === 'presencial' || modality === 'hibrido') && (
              <div className="space-y-2">
                <Label htmlFor="location">
                  <MapPin className="h-4 w-4 inline mr-1" />
                  Local *
                </Label>
                <Input
                  id="location"
                  placeholder="Endereço do evento"
                  {...form.register('location')}
                />
                {form.formState.errors.location && (
                  <p className="text-sm text-destructive">{form.formState.errors.location.message}</p>
                )}
              </div>
            )}

            {(modality === 'online' || modality === 'hibrido') && (
              <div className="space-y-2">
                <Label htmlFor="transmission_link">
                  <Video className="h-4 w-4 inline mr-1" />
                  Link da Transmissão *
                </Label>
                <Input
                  id="transmission_link"
                  placeholder="https://zoom.us/... ou https://meet.google.com/..."
                  {...form.register('transmission_link')}
                />
                {form.formState.errors.transmission_link && (
                  <p className="text-sm text-destructive">{form.formState.errors.transmission_link.message}</p>
                )}
              </div>
            )}

            {/* Workload & Price */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="workload_hours">
                  <Clock className="h-4 w-4 inline mr-1" />
                  Carga Horária *
                </Label>
                <Input
                  id="workload_hours"
                  type="number"
                  min={1}
                  {...form.register('workload_hours')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">
                  <DollarSign className="h-4 w-4 inline mr-1" />
                  Preço (R$)
                </Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0 para gratuito"
                  {...form.register('price')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_participants">Máx. Participantes</Label>
                <Input
                  id="max_participants"
                  type="number"
                  min={0}
                  placeholder="Sem limite"
                  {...form.register('max_participants')}
                />
              </div>
            </div>

            {/* Cover Image */}
            <div className="space-y-2">
              <Label htmlFor="cover_image_file">Imagem de Capa</Label>
              {coverPreview ? (
                <div className="relative w-full max-w-md">
                  <img
                    src={coverPreview}
                    alt="Pré-visualização da capa do evento"
                    className="w-full h-48 object-cover rounded-lg border border-border"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8"
                    onClick={clearCoverFile}
                    aria-label="Remover imagem de capa"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <label
                  htmlFor="cover_image_file"
                  className="flex flex-col items-center justify-center w-full max-w-md h-40 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">
                    Clique para selecionar uma imagem
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
                    PNG, JPG ou WEBP — máx. 5MB
                  </span>
                </label>
              )}
              <Input
                id="cover_image_file"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleCoverFileChange}
              />
            </div>

            {/* Visibility */}
            <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-3">
              <Label className="text-base">Visibilidade do evento</Label>
              <RadioGroup
                value={visibility}
                onValueChange={(v) => form.setValue('visibility', v as 'public' | 'internal')}
                className="space-y-2"
              >
                <div className="flex items-start gap-2">
                  <RadioGroupItem value="public" id="vis-public" className="mt-1" />
                  <Label htmlFor="vis-public" className="cursor-pointer font-normal">
                    <span className="font-medium">Público</span>
                    <p className="text-xs text-muted-foreground">Aparece em /eventos e notifica seguidores.</p>
                  </Label>
                </div>
                <div className="flex items-start gap-2">
                  <RadioGroupItem value="internal" id="vis-internal" className="mt-1" />
                  <Label htmlFor="vis-internal" className="cursor-pointer font-normal">
                    <span className="font-medium">Interno (reunião do grupo)</span>
                    <p className="text-xs text-muted-foreground">
                      Visível só para a equipe do grupo. Não notifica seguidores. Não gera certificado público.
                    </p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Follower discount (only public + paid) */}
            {visibility === 'public' && Number(form.watch('price') || 0) > 0 && (
              <div className="space-y-2">
                <Label htmlFor="follower_discount">Desconto para seguidores (%)</Label>
                <Input
                  id="follower_discount"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  placeholder="0"
                  {...form.register('follower_discount')}
                />
                <p className="text-xs text-muted-foreground">
                  {followerDiscount > 0
                    ? `Seguidores pagam R$ ${(Number(form.watch('price')) * (1 - followerDiscount / 100)).toFixed(2)} em vez de R$ ${Number(form.watch('price')).toFixed(2)}.`
                    : 'Defina um % para incentivar quem já segue o grupo.'}
                </p>
              </div>
            )}

            {/* FAQ */}
            <div className="rounded-lg border border-border/50 p-4 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label className="flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4 text-primary" />
                    Perguntas frequentes
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Responda antecipadamente as dúvidas mais comuns dos participantes.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addFaqItem}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Adicionar
                </Button>
              </div>

              {faq.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma pergunta adicionada ainda.
                </p>
              ) : (
                <div className="space-y-4">
                  {faq.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-lg bg-muted/30 p-3 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Label className="text-sm">Pergunta {index + 1}</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeFaqItem(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Ex: Preciso levar material?"
                        value={item.question}
                        onChange={(e) => updateFaqItem(index, 'question', e.target.value)}
                      />
                      <Textarea
                        placeholder="Resposta"
                        rows={2}
                        value={item.answer}
                        onChange={(e) => updateFaqItem(index, 'answer', e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>


            {/* Save as template */}
            {!isEditMode && (
              <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="save-as-template"
                    checked={saveAsTemplate}
                    onCheckedChange={(v) => setSaveAsTemplate(!!v)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="save-as-template" className="cursor-pointer flex items-center gap-1.5">
                      <BookTemplate className="h-4 w-4 text-primary" />
                      Salvar este evento como template
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Reutilize esta configuração depois para criar eventos parecidos.
                    </p>
                  </div>
                </div>
                {saveAsTemplate && (
                  <div className="space-y-1.5 pl-7">
                    <Label htmlFor="template-name" className="text-sm">
                      Nome do template *
                    </Label>
                    <Input
                      id="template-name"
                      placeholder="Ex: Workshop semanal de Cardiologia"
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={form.handleSubmit((data) => onSubmit(data, false))}
                disabled={loading || (saveAsTemplate && !templateName.trim())}
              >
                Salvar Rascunho
              </Button>
              <Button
                type="button"
                className="flex-1 gradient-primary"
                onClick={form.handleSubmit((data) => onSubmit(data, true))}
                disabled={loading || (saveAsTemplate && !templateName.trim())}
              >
                {loading ? 'Salvando...' : isEditMode ? 'Salvar e Publicar' : 'Publicar Evento'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <TemplatePickerDialog
        open={showTemplatePicker}
        onOpenChange={setShowTemplatePicker}
        studyGroupId={studyGroup?.id}
        onSelect={applyTemplate}
      />
    </div>
  );
}
