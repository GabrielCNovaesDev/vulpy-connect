import { COURSES } from './constants';

// XP rewards
export const XP_REWARDS = {
  CHECKIN_PER_HOUR: 50,
  CERTIFICATE_PER_HOUR: 100,
  RATING: 25,
} as const;

// Calculates user level: floor(sqrt(xp/100)) + 1
export function calculateLevel(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

// XP required to reach a given level
export function xpForLevel(level: number): number {
  return Math.pow(level - 1, 2) * 100;
}

// Returns progress info for current XP
export function getLevelProgress(xp: number) {
  const level = calculateLevel(xp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpInLevel = xp - currentLevelXp;
  const xpNeededForLevel = nextLevelXp - currentLevelXp;
  const percent = Math.min(100, (xpInLevel / xpNeededForLevel) * 100);

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    xpInLevel,
    xpNeededForLevel,
    xpToNextLevel: nextLevelXp - xp,
    percent,
  };
}

// Level title based on level number
export function getLevelTitle(level: number): string {
  if (level >= 20) return 'Lenda Acadêmica';
  if (level >= 15) return 'Mestre do Conhecimento';
  if (level >= 10) return 'Especialista';
  if (level >= 7) return 'Avançado';
  if (level >= 5) return 'Intermediário';
  if (level >= 3) return 'Iniciante Dedicado';
  return 'Calouro';
}

// Achievement criteria types
export interface AchievementCriteria {
  type:
    | 'xp_total'
    | 'xp_course'
    | 'certified_hours'
    | 'certificates_count'
    | 'unique_areas'
    | 'checkins_count'
    | 'ratings_count'
    | 'subcategory'
    | 'subcategory_hours'
    | 'course_events'
    | 'groups_followed'
    | 'monthly_hours'
    | 'events_completed';
  value: number | string;
  course?: string;
  hours?: number;
}

// Category labels
export function getCategoryLabel(category: string): string {
  if (category === 'general') return 'Geral';
  const course = COURSES.find((c) => c.id === category);
  return course?.label || category;
}

export function getCategoryIcon(category: string): string {
  if (category === 'general') return '✨';
  const course = COURSES.find((c) => c.id === category);
  return course?.icon || '🏆';
}
