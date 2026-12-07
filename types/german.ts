import type { GermanTopic } from "@/types/career";

export type GermanWord = {
  id: string;
  lemma: string;
  article: "der" | "die" | "das" | null;
  english: string;
  urdu: string;
  plural: string | null;
  pronunciation: string;
  exampleDe: string;
  exampleEn: string;
  exampleUr: string;
  topic: GermanTopic;
  level: "A1" | "A2";
};

export type GrammarTopic = {
  id: string;
  order: number;
  titleEn: string;
  titleUr: string;
  explainEn: string;
  explainUr: string;
  structureNoteEn: string;
  structureNoteUr: string;
  examples: { de: string; en: string; ur: string }[];
  exercises: GrammarExercise[];
};

export type GrammarExercise = {
  id: string;
  promptEn: string;
  promptUr: string;
  kind: "mcq" | "fill" | "transform";
  options?: string[];
  answer: string;
  explainEn: string;
  explainUr: string;
};

export type ConversationScenario = {
  id: string;
  titleEn: string;
  titleUr: string;
  level: "A1" | "A2";
  settingEn: string;
  settingUr: string;
  prompts: {
    id: string;
    npcDe: string;
    hintEn: string;
    hintUr: string;
    accepted: string[];
    nativeDe: string;
    feedbackEn: string;
    feedbackUr: string;
  }[];
};

export type PlacementQuestion = {
  id: string;
  kind: "vocab" | "article" | "grammar" | "sentence";
  promptEn: string;
  promptUr: string;
  promptDe?: string;
  options?: string[];
  answer: string;
  weakArea: string;
};

export type LessonPhase =
  | "revision"
  | "vocab"
  | "grammar"
  | "conversation"
  | "exercises"
  | "test"
  | "summary";

export type PracticePrompt = {
  id: string;
  kind:
    | "translate_de_en"
    | "translate_en_de"
    | "article"
    | "mcq"
    | "cloze"
    | "sentence"
    | "conversation";
  prompt: string;
  promptUr?: string;
  options?: string[];
  answer?: string;
  wordId?: string;
  explainEn: string;
  explainUr: string;
  accepted?: string[];
  nativeDe?: string;
  scenarioId?: string;
};

export type DailyLessonPlan = {
  dateKey: string;
  revisionWordIds: string[];
  newWords: GermanWord[];
  grammarTopic: GrammarTopic;
  conversation: ConversationScenario;
  exercises: PracticePrompt[];
  test: PracticePrompt[];
};
