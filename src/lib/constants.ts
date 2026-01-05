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

export type UserType = 'student' | 'study_group';
export type EventModality = 'presencial' | 'online' | 'hibrido';
export type EventStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled';
