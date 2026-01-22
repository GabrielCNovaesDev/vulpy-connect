export const COURSES = [
  { id: 'medicina', label: 'Medicina', icon: '🩺' },
  { id: 'direito', label: 'Direito', icon: '⚖️' },
  { id: 'veterinaria', label: 'Veterinária', icon: '🐾' },
  { id: 'engenharia', label: 'Engenharia', icon: '⚙️' },
  { id: 'psicologia', label: 'Psicologia', icon: '🧠' },
  { id: 'administracao', label: 'Administração', icon: '📊' },
  { id: 'enfermagem', label: 'Enfermagem', icon: '💉' },
  { id: 'odontologia', label: 'Odontologia', icon: '🦷' },
] as const;

export const EVENT_AREAS = [
  { id: 'cardiologia', label: 'Cardiologia', course: 'medicina' },
  { id: 'neurologia', label: 'Neurologia', course: 'medicina' },
  { id: 'pediatria', label: 'Pediatria', course: 'medicina' },
  { id: 'ortopedia', label: 'Ortopedia', course: 'medicina' },
  { id: 'civil', label: 'Direito Civil', course: 'direito' },
  { id: 'penal', label: 'Direito Penal', course: 'direito' },
  { id: 'trabalhista', label: 'Direito Trabalhista', course: 'direito' },
  { id: 'tributario', label: 'Direito Tributário', course: 'direito' },
  { id: 'clinica-veterinaria', label: 'Clínica Veterinária', course: 'veterinaria' },
  { id: 'cirurgia-veterinaria', label: 'Cirurgia Veterinária', course: 'veterinaria' },
  { id: 'mecanica', label: 'Mecânica', course: 'engenharia' },
  { id: 'civil-eng', label: 'Engenharia Civil', course: 'engenharia' },
  { id: 'eletrica', label: 'Elétrica', course: 'engenharia' },
  { id: 'clinica-psicologia', label: 'Clínica', course: 'psicologia' },
  { id: 'organizacional', label: 'Organizacional', course: 'psicologia' },
  { id: 'marketing', label: 'Marketing', course: 'administracao' },
  { id: 'financas', label: 'Finanças', course: 'administracao' },
  { id: 'emergencia', label: 'Emergência', course: 'enfermagem' },
  { id: 'uti', label: 'UTI', course: 'enfermagem' },
  { id: 'ortodontia', label: 'Ortodontia', course: 'odontologia' },
  { id: 'endodontia', label: 'Endodontia', course: 'odontologia' },
] as const;

export const COURSE_SUBCATEGORIES: Record<string, { id: string; label: string }[]> = {
  medicina: [
    { id: 'anatomia', label: 'Anatomia' },
    { id: 'fisiologia', label: 'Fisiologia' },
    { id: 'farmacologia', label: 'Farmacologia' },
    { id: 'semiologia', label: 'Semiologia' },
    { id: 'patologia', label: 'Patologia' },
    { id: 'emergencia-med', label: 'Emergência' },
    { id: 'diagnostico-imagem', label: 'Diagnóstico por Imagem' },
    { id: 'etica-medica', label: 'Ética Médica' },
    { id: 'saude-publica', label: 'Saúde Pública' },
    { id: 'cirurgia', label: 'Cirurgia' },
    { id: 'clinica-medica', label: 'Clínica Médica' },
    { id: 'pediatria-med', label: 'Pediatria' },
    { id: 'ginecologia', label: 'Ginecologia' },
    { id: 'psiquiatria', label: 'Psiquiatria' },
    { id: 'geriatria', label: 'Geriatria' },
  ],
  direito: [
    { id: 'constitucional', label: 'Constitucional' },
    { id: 'civil-dir', label: 'Civil' },
    { id: 'penal-dir', label: 'Penal' },
    { id: 'trabalhista-dir', label: 'Trabalhista' },
    { id: 'tributario-dir', label: 'Tributário' },
    { id: 'administrativo', label: 'Administrativo' },
    { id: 'processual', label: 'Processual' },
    { id: 'empresarial', label: 'Empresarial' },
    { id: 'ambiental', label: 'Ambiental' },
    { id: 'internacional', label: 'Internacional' },
    { id: 'etica-profissional-dir', label: 'Ética Profissional' },
    { id: 'direitos-humanos', label: 'Direitos Humanos' },
    { id: 'pratica-juridica', label: 'Prática Jurídica' },
    { id: 'filosofia-direito', label: 'Filosofia do Direito' },
  ],
  veterinaria: [
    { id: 'anatomia-animal', label: 'Anatomia Animal' },
    { id: 'fisiologia-animal', label: 'Fisiologia Animal' },
    { id: 'clinica-pequenos', label: 'Clínica de Pequenos Animais' },
    { id: 'clinica-grandes', label: 'Clínica de Grandes Animais' },
    { id: 'cirurgia-vet', label: 'Cirurgia Veterinária' },
    { id: 'zoonoses', label: 'Zoonoses' },
    { id: 'patologia-animal', label: 'Patologia Animal' },
    { id: 'nutricao-animal', label: 'Nutrição Animal' },
    { id: 'bem-estar-animal', label: 'Bem-estar Animal' },
    { id: 'animais-silvestres', label: 'Animais Silvestres' },
    { id: 'reproducao-animal', label: 'Reprodução Animal' },
    { id: 'diagnostico-vet', label: 'Diagnóstico Veterinário' },
  ],
  engenharia: [
    { id: 'calculo', label: 'Cálculo' },
    { id: 'fisica', label: 'Física' },
    { id: 'mecanica-eng', label: 'Mecânica' },
    { id: 'resistencia-materiais', label: 'Resistência dos Materiais' },
    { id: 'eletricidade', label: 'Eletricidade' },
    { id: 'automacao', label: 'Automação' },
    { id: 'projetos', label: 'Projetos' },
    { id: 'gestao-obras', label: 'Gestão de Obras' },
    { id: 'sustentabilidade', label: 'Sustentabilidade' },
    { id: 'desenho-tecnico', label: 'Desenho Técnico' },
    { id: 'programacao', label: 'Programação' },
    { id: 'termodinamica', label: 'Termodinâmica' },
    { id: 'hidraulica', label: 'Hidráulica' },
    { id: 'materiais', label: 'Materiais' },
  ],
  psicologia: [
    { id: 'clinica-psi', label: 'Clínica' },
    { id: 'organizacional-psi', label: 'Organizacional' },
    { id: 'escolar', label: 'Escolar' },
    { id: 'social', label: 'Social' },
    { id: 'neuropsicologia', label: 'Neuropsicologia' },
    { id: 'psicanalise', label: 'Psicanálise' },
    { id: 'tcc', label: 'TCC' },
    { id: 'avaliacao-psicologica', label: 'Avaliação Psicológica' },
    { id: 'desenvolvimento-humano', label: 'Desenvolvimento Humano' },
    { id: 'psicopatologia', label: 'Psicopatologia' },
    { id: 'etica-psi', label: 'Ética Profissional' },
    { id: 'saude-mental', label: 'Saúde Mental' },
    { id: 'terapia-familiar', label: 'Terapia Familiar' },
  ],
  administracao: [
    { id: 'marketing-adm', label: 'Marketing' },
    { id: 'financas-adm', label: 'Finanças' },
    { id: 'gestao-pessoas', label: 'Gestão de Pessoas' },
    { id: 'logistica', label: 'Logística' },
    { id: 'empreendedorismo', label: 'Empreendedorismo' },
    { id: 'estrategia', label: 'Estratégia' },
    { id: 'contabilidade', label: 'Contabilidade' },
    { id: 'economia', label: 'Economia' },
    { id: 'vendas', label: 'Vendas' },
    { id: 'negociacao', label: 'Negociação' },
    { id: 'lideranca', label: 'Liderança' },
    { id: 'gestao-projetos', label: 'Gestão de Projetos' },
    { id: 'analise-dados', label: 'Análise de Dados' },
  ],
  enfermagem: [
    { id: 'emergencia-enf', label: 'Emergência' },
    { id: 'uti-enf', label: 'UTI' },
    { id: 'centro-cirurgico', label: 'Centro Cirúrgico' },
    { id: 'saude-coletiva', label: 'Saúde Coletiva' },
    { id: 'pediatria-enf', label: 'Pediatria' },
    { id: 'obstetricia', label: 'Obstetrícia' },
    { id: 'geriatria-enf', label: 'Geriatria' },
    { id: 'farmacologia-enf', label: 'Farmacologia' },
    { id: 'semiologia-enf', label: 'Semiologia' },
    { id: 'etica-enf', label: 'Ética Profissional' },
    { id: 'administracao-hospitalar', label: 'Administração Hospitalar' },
    { id: 'saude-mental-enf', label: 'Saúde Mental' },
    { id: 'cuidados-paliativos', label: 'Cuidados Paliativos' },
  ],
  odontologia: [
    { id: 'ortodontia-odo', label: 'Ortodontia' },
    { id: 'endodontia-odo', label: 'Endodontia' },
    { id: 'periodontia', label: 'Periodontia' },
    { id: 'protese', label: 'Prótese' },
    { id: 'cirurgia-odo', label: 'Cirurgia' },
    { id: 'dentistica', label: 'Dentística' },
    { id: 'radiologia-odo', label: 'Radiologia' },
    { id: 'saude-bucal-coletiva', label: 'Saúde Bucal Coletiva' },
    { id: 'odontopediatria', label: 'Odontopediatria' },
    { id: 'implantodontia', label: 'Implantodontia' },
    { id: 'estetica-dental', label: 'Estética Dental' },
    { id: 'farmacologia-odo', label: 'Farmacologia' },
    { id: 'etica-odo', label: 'Ética Profissional' },
  ],
};

// Helper function to get subcategories by course ID
export function getSubcategoriesByCourse(courseId: string): { id: string; label: string }[] {
  return COURSE_SUBCATEGORIES[courseId] || [];
}

// Helper function to get course ID from area
export function getCourseFromArea(areaId: string): string | undefined {
  const area = EVENT_AREAS.find(a => a.id === areaId);
  return area?.course;
}

// Helper function to get subcategory label by ID
export function getSubcategoryLabel(subcategoryId: string): string | undefined {
  for (const courseId of Object.keys(COURSE_SUBCATEGORIES)) {
    const subcategory = COURSE_SUBCATEGORIES[courseId].find(s => s.id === subcategoryId);
    if (subcategory) return subcategory.label;
  }
  return undefined;
}

// Get all subcategories as a flat array
export function getAllSubcategories(): { id: string; label: string; course: string }[] {
  const all: { id: string; label: string; course: string }[] = [];
  for (const [courseId, subcategories] of Object.entries(COURSE_SUBCATEGORIES)) {
    for (const sub of subcategories) {
      all.push({ ...sub, course: courseId });
    }
  }
  return all;
}

export type UserType = 'student' | 'study_group';
export type EventModality = 'presencial' | 'online' | 'hibrido';
export type EventStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';

export const MAX_SUBCATEGORIES = 8;
