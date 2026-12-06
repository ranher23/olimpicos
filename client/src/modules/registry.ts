import type { OlympiadModule } from '../types';

export interface OlympiadPluginMeta {
  slug: string;
  shortLabel: string;
  badgeText: string;
  color: string;
  colorDark: string;
  softBg: string;
  hasBilingualSwitch: boolean;
  hasMockExam: boolean;
  hasInteractiveLab: boolean;
  hasContestMode: boolean;
}

const KNOWN_PLUGINS: Record<string, OlympiadPluginMeta> = {
  math: {
    slug: 'math',
    shortLabel: 'Matemáticas',
    badgeText: 'Canguro · ES / EN',
    color: '#22C55E',
    colorDark: '#15803D',
    softBg: '#DCFCE7',
    hasBilingualSwitch: true,
    hasMockExam: true,
    hasInteractiveLab: true,
    hasContestMode: false
  },
  spelling: {
    slug: 'spelling',
    shortLabel: 'Deletreo / Bee',
    badgeText: 'RAE & Scripps · ES / EN',
    color: '#F59E0B',
    colorDark: '#B45309',
    softBg: '#FEF3C7',
    hasBilingualSwitch: true,
    hasMockExam: false,
    hasInteractiveLab: false,
    hasContestMode: true
  },
  chemistry: {
    slug: 'chemistry',
    shortLabel: 'Química',
    badgeText: 'Próximamente',
    color: '#0EA5E9',
    colorDark: '#0369A1',
    softBg: '#E0F2FE',
    hasBilingualSwitch: true,
    hasMockExam: false,
    hasInteractiveLab: false,
    hasContestMode: false
  },
  robotics: {
    slug: 'robotics',
    shortLabel: 'Robótica',
    badgeText: 'Próximamente',
    color: '#EC4899',
    colorDark: '#BE185D',
    softBg: '#FCE7F3',
    hasBilingualSwitch: true,
    hasMockExam: false,
    hasInteractiveLab: false,
    hasContestMode: false
  }
};

export function getPluginMeta(mod: OlympiadModule): OlympiadPluginMeta {
  if (KNOWN_PLUGINS[mod.slug]) {
    return KNOWN_PLUGINS[mod.slug];
  }
  return {
    slug: mod.slug,
    shortLabel: mod.name.replace(/^Olimpiada de\s+/i, ''),
    badgeText: mod.status === 'active' ? 'Módulo Personalizado' : 'Próximamente',
    color: mod.accent_color || '#0EA5E9',
    colorDark: '#1E3A8A',
    softBg: '#E0F2FE',
    hasBilingualSwitch: true,
    hasMockExam: false,
    hasInteractiveLab: false,
    hasContestMode: false
  };
}
