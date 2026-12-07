import { getConversations, getGrammarPack, getVocabPack, wordById } from "@/services/german/content";
import { pickGrammarTopic, unlockGrammarDefaults } from "@/services/german/curriculum";
import { pickRevisionWordIds } from "@/services/german/srs";
import type { GermanGrammarProgress, GermanVocabProgress } from "@/types/career";
import type { DailyLessonPlan, GermanWord, PracticePrompt } from "@/types/german";

const TOPICS_ROTATION = [
  "everyday",
  "shopping",
  "university",
  "work",
  "travel",
  "food",
  "healthcare",
  "social",
  "government",
] as const;

function dayIndex(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function pickNewWords(
  dateKey: string,
  progress: GermanVocabProgress[],
  count = 10,
): GermanWord[] {
  const introduced = new Set(progress.filter((p) => p.introducedOn).map((p) => p.wordId));
  const topic = TOPICS_ROTATION[dayIndex(dateKey) % TOPICS_ROTATION.length];
  const pack = getVocabPack();
  const preferred = pack.filter((w) => w.topic === topic && !introduced.has(w.id));
  const fallback = pack.filter((w) => !introduced.has(w.id));
  const pool = [...preferred, ...fallback.filter((w) => !preferred.some((p) => p.id === w.id))];
  return pool.slice(0, count);
}

export function buildExercises(words: GermanWord[]): PracticePrompt[] {
  const prompts: PracticePrompt[] = [];
  for (const word of words.slice(0, 4)) {
    prompts.push({
      id: `ex_art_${word.id}`,
      kind: "article",
      prompt: `Article for “${word.lemma}”?`,
      promptUr: `“${word.lemma}” کا آرٹیکل؟`,
      options: ["der", "die", "das", "—"],
      answer: word.article ?? "—",
      wordId: word.id,
      explainEn: word.article ? `${word.article} ${word.lemma}` : `${word.lemma} has no article.`,
      explainUr: word.article ? `${word.article} ${word.lemma}` : "اس لفظ کا آرٹیکل نہیں۔",
    });
    prompts.push({
      id: `ex_tr_${word.id}`,
      kind: "translate_de_en",
      prompt: `What does “${word.lemma}” mean in English?`,
      promptUr: `“${word.lemma}” کا انگریزی مطلب؟`,
      answer: word.english,
      wordId: word.id,
      explainEn: `${word.lemma} = ${word.english} (${word.urdu})`,
      explainUr: `${word.lemma} = ${word.english} / ${word.urdu}`,
    });
  }
  return prompts.slice(0, 6);
}

export function buildDailyTest(words: GermanWord[], grammarId: string): PracticePrompt[] {
  const test: PracticePrompt[] = [];
  for (const word of words.slice(0, 5)) {
    test.push({
      id: `test_v_${word.id}`,
      kind: "mcq",
      prompt: `“${word.lemma}” means…`,
      promptUr: `“${word.lemma}” کا مطلب…`,
      options: shuffleUnique([
        word.english,
        ...getVocabPack()
          .filter((w) => w.id !== word.id)
          .slice(0, 8)
          .map((w) => w.english),
      ]).slice(0, 4),
      answer: word.english,
      wordId: word.id,
      explainEn: `${word.article ? word.article + " " : ""}${word.lemma} = ${word.english}`,
      explainUr: `${word.lemma} = ${word.urdu}`,
    });
  }
  const grammar = getGrammarPack().find((g) => g.id === grammarId) ?? getGrammarPack()[0];
  for (const ex of grammar.exercises.slice(0, 3)) {
    test.push({
      id: `test_g_${ex.id}`,
      kind: ex.kind === "mcq" ? "mcq" : "cloze",
      prompt: ex.promptEn,
      promptUr: ex.promptUr,
      options: ex.options,
      answer: ex.answer,
      explainEn: ex.explainEn,
      explainUr: ex.explainUr,
    });
  }
  for (const word of words.slice(0, 2)) {
    test.push({
      id: `test_s_${word.id}`,
      kind: "sentence",
      prompt: `Write a short German sentence using “${word.lemma}”. (Hint: ${word.exampleDe})`,
      promptUr: `“${word.lemma}” سے جرمن جملہ لکھیں۔`,
      answer: word.exampleDe,
      wordId: word.id,
      explainEn: `Model: ${word.exampleDe}`,
      explainUr: `مثال: ${word.exampleDe} — ${word.exampleUr}`,
    });
  }
  return test;
}

function shuffleUnique(items: string[]): string[] {
  const uniq = [...new Set(items)];
  for (let i = uniq.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
  }
  return uniq;
}

export function buildGrammarExercises(topicId: string): PracticePrompt[] {
  const grammar = getGrammarPack().find((g) => g.id === topicId) ?? getGrammarPack()[0];
  return grammar.exercises.map((ex) => ({
    id: `gram_${ex.id}`,
    kind: ex.kind === "mcq" ? "mcq" : "cloze",
    prompt: ex.promptEn,
    promptUr: ex.promptUr,
    options: ex.options,
    answer: ex.answer,
    explainEn: ex.explainEn,
    explainUr: ex.explainUr,
  }));
}

export function buildDailyLesson(input: {
  dateKey: string;
  vocabProgress: GermanVocabProgress[];
  grammarProgress: GermanGrammarProgress[];
}): DailyLessonPlan {
  const grammarProgress = unlockGrammarDefaults(input.grammarProgress);
  const revisionIds = pickRevisionWordIds(input.vocabProgress, 6);
  const newWords = pickNewWords(input.dateKey, input.vocabProgress, 10);
  const grammarTopic = pickGrammarTopic(grammarProgress);
  const level = "A1" as const;
  const convos = getConversations().filter((c) => c.level === level || c.level === "A2");
  const conversation = convos[dayIndex(input.dateKey) % Math.max(1, convos.length)] ?? convos[0];
  const revisionWords = revisionIds.map((id) => wordById(id)).filter(Boolean) as GermanWord[];
  const exerciseWords = [...revisionWords, ...newWords];

  return {
    dateKey: input.dateKey,
    revisionWordIds: revisionIds,
    newWords,
    grammarTopic,
    conversation,
    exercises: [...buildGrammarExercises(grammarTopic.id), ...buildExercises(exerciseWords)].slice(0, 8),
    test: buildDailyTest(newWords, grammarTopic.id),
  };
}

export { unlockGrammarDefaults, pickGrammarTopic } from "@/services/german/curriculum";
