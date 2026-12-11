export type UserRole = 'student' | 'teacher' | 'admin';

export interface UserBadge {
  badge_code: string;
  earned_at: string;
  title?: string;
  description?: string;
  icon?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  grade: number;
  avatar: string;
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  hearts: number;
  created_at?: string;
  badges?: UserBadge[];
}

export interface OlympiadModule {
  id: number;
  slug: string;
  name: string;
  name_en: string;
  description: string;
  description_en: string;
  icon: string;
  accent_color: string;
  status: 'active' | 'coming_soon' | 'disabled';
  unit_count?: number;
  question_count?: number;
  config?: {
    languages?: Array<'es' | 'en'>;
    supportsMockExam?: boolean;
    supportsInteractiveLab?: boolean;
    supportsContestMode?: boolean;
    grades?: number[];
    examFormat?: string;
  };
}

export interface UnitItem {
  id: number;
  module_id: number;
  track: string;
  min_grade: number;
  max_grade: number;
  order_index: number;
  title: string;
  title_en: string;
  subtitle: string;
  subtitle_en: string;
  unit_type: 'lesson' | 'interactive_lab' | 'mock_exam';
  question_count: number;
  attempts_count: number;
  best_ratio: number | null;
}

export interface DiagramSpec {
  type:
    | 'balance'
    | 'grid_shaded'
    | 'clock'
    | 'pyramid'
    | 'rect_perimeter'
    | 'sequence'
    | 'fraction_bar'
    | 'shape_2d'
    | 'solid_3d'
    | 'symmetry_fold'
    | 'line_chart'
    | 'bar_chart'
    | 'composite_l'
    | 'spinners'
    | 'fraction_remainder'
    | 'percentage_grid'
    | 'average_bars';
  data: Record<string, unknown>;
}

export interface LocalizedQuestion {
  id: number;
  module_id: number;
  unit_id: number | null;
  track: string;
  min_grade: number;
  max_grade: number;
  points: number;
  topic: string;
  question_type: 'mcq' | 'fraction_lab' | 'spelling_audio' | 'orthography_rule';
  prompt: string;
  payload: {
    options?: string[];
    diagram?: DiagramSpec | null;
    word?: string;
    language?: 'es' | 'en';
    definition?: string;
    sentence?: string;
    partOfSpeech?: string;
    originOrRule?: string;
    syllables?: string;
  };
  answer_key: string;
  explanation: string;
  language: 'es' | 'en';
  has_english: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  id: number;
  name: string;
  grade: number;
  avatar: string;
  xp: number;
  streak_days: number;
  badge_count: number;
  league: string;
}

export interface Classroom {
  id: number;
  teacher_id: number;
  teacher_name?: string;
  name: string;
  grade: number;
  join_code: string;
  student_count?: number;
  assignment_count?: number;
  created_at: string;
}

export interface Assignment {
  id: number;
  classroom_id: number;
  classroom_name?: string;
  module_id: number;
  module_slug?: string;
  module_name?: string;
  unit_id: number | null;
  unit_title?: string | null;
  title: string;
  assignment_type: 'lesson' | 'mock_exam' | 'lab' | 'contest';
  language: 'es' | 'en';
  due_date: string | null;
  user_attempts?: number;
}
