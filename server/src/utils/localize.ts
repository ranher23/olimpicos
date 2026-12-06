export interface RawQuestionRow {
  id: number;
  module_id: number;
  unit_id: number | null;
  track: string;
  min_grade: number;
  max_grade: number;
  points: number;
  topic: string;
  question_type: string;
  prompt: string;
  payload_json: string;
  answer_key: string;
  explanation: string;
  translations_json: string;
  created_by: number | null;
  created_at: string;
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
  question_type: string;
  prompt: string;
  payload: Record<string, unknown>;
  answer_key: string;
  explanation: string;
  language: 'es' | 'en';
  has_english: boolean;
}

export function localizeQuestion(row: RawQuestionRow, lang: 'es' | 'en' = 'es'): LocalizedQuestion {
  let payload: Record<string, unknown> = {};
  let translations: Record<string, Record<string, unknown>> = {};

  try {
    payload = JSON.parse(row.payload_json || '{}');
  } catch {
    payload = {};
  }

  try {
    translations = JSON.parse(row.translations_json || '{}');
  } catch {
    translations = {};
  }

  const enData = translations.en;
  const hasEnglish = Boolean(enData && typeof enData.prompt === 'string' && enData.prompt.trim().length > 0);

  if (lang === 'en' && hasEnglish) {
    return {
      id: row.id,
      module_id: row.module_id,
      unit_id: row.unit_id,
      track: row.track,
      min_grade: row.min_grade,
      max_grade: row.max_grade,
      points: row.points,
      topic: typeof enData.topic === 'string' && enData.topic ? enData.topic : row.topic,
      question_type: row.question_type,
      prompt: String(enData.prompt),
      payload: {
        ...payload,
        options: Array.isArray(enData.options) ? enData.options : payload.options
      },
      answer_key: row.answer_key,
      explanation: typeof enData.explanation === 'string' && enData.explanation ? enData.explanation : row.explanation,
      language: 'en',
      has_english: true
    };
  }

  return {
    id: row.id,
    module_id: row.module_id,
    unit_id: row.unit_id,
    track: row.track,
    min_grade: row.min_grade,
    max_grade: row.max_grade,
    points: row.points,
    topic: row.topic,
    question_type: row.question_type,
    prompt: row.prompt,
    payload,
    answer_key: row.answer_key,
    explanation: row.explanation,
    language: row.track === 'en' ? 'en' : 'es',
    has_english: hasEnglish
  };
}
