"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { SpeakButton } from "@/components/german/SpeakButton";
import { Field, TextInput } from "@/components/ui/Field";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { wordById } from "@/services/german/content";
import { buildDailyLesson } from "@/services/german/lessonBuilder";
import { answersMatch, conversationMatch, percent } from "@/services/german/scoring";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { createId } from "@/services/timetable/recurrence";
import { useCareerStore } from "@/stores/careerStore";
import { usePlannerStore } from "@/stores/plannerStore";
import type { LessonPhase, PracticePrompt } from "@/types/german";

const PHASES: LessonPhase[] = [
  "revision",
  "vocab",
  "grammar",
  "conversation",
  "exercises",
  "test",
  "summary",
];

export default function GermanLessonPage() {
  const { t } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const profile = useCareerStore((s) => s.profile);
  const vocabProgress = useCareerStore((s) => s.vocabProgress);
  const grammarProgress = useCareerStore((s) => s.grammarProgress);
  const introduceWords = useCareerStore((s) => s.introduceWords);
  const recordVocabAnswer = useCareerStore((s) => s.recordVocabAnswer);
  const recordAttempt = useCareerStore((s) => s.recordAttempt);
  const setGrammarProgress = useCareerStore((s) => s.setGrammarProgress);
  const saveSession = useCareerStore((s) => s.saveSession);
  const addTask = usePlannerStore((s) => s.addTask);
  const plannerTasks = usePlannerStore((s) => s.tasks);

  const lesson = useMemo(
    () => buildDailyLesson({ dateKey: today, vocabProgress, grammarProgress }),
    // Keep lesson stable for the day once opened.
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- intentional freeze for session
    [today],
  );

  const [sessionId] = useState(() => createId("gsess"));
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [promptIndex, setPromptIndex] = useState(0);
  const [convoIndex, setConvoIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [scores, setScores] = useState({
    vocab: 0,
    grammar: 0,
    testCorrect: 0,
    testTotal: 0,
    exerciseCorrect: 0,
    exerciseTotal: 0,
  });
  const [phasesDone, setPhasesDone] = useState<Record<string, boolean>>({});
  const [introduced, setIntroduced] = useState(false);

  const phase = PHASES[phaseIndex];

  if (!profile.placementCompleted) {
    return (
      <div className="planner-panel rise">
        <p>{t("german.placementHint")}</p>
        <Link href="/german/assess" className="ui-btn ui-btn--primary">
          {t("german.startPlacement")}
        </Link>
      </div>
    );
  }

  function nextPhase() {
    const current = PHASES[phaseIndex];
    const nextDone = { ...phasesDone, [current]: true };
    setPhasesDone(nextDone);
    setAnswer("");
    setFeedback(null);
    setPromptIndex(0);
    setWordIndex(0);
    setConvoIndex(0);
    if (phaseIndex >= PHASES.length - 1) return;
    setPhaseIndex((i) => i + 1);
  }

  async function ensureIntroduced() {
    if (introduced) return;
    await introduceWords(
      lesson.newWords.map((w) => w.id),
      today,
    );
    setIntroduced(true);
  }

  async function checkPrompt(prompt: PracticePrompt, opts?: { vocab?: boolean; test?: boolean; exercise?: boolean }) {
    if (feedback) {
      setFeedback(null);
      setAnswer("");
      if (opts?.test) {
        if (promptIndex + 1 >= lesson.test.length) {
          nextPhase();
        } else setPromptIndex((i) => i + 1);
        return;
      }
      if (opts?.exercise) {
        if (promptIndex + 1 >= lesson.exercises.length) nextPhase();
        else setPromptIndex((i) => i + 1);
        return;
      }
      return;
    }

    let ok = false;
    if (prompt.kind === "conversation") {
      ok = conversationMatch(answer, prompt.accepted ?? []);
    } else if (prompt.kind === "sentence") {
      ok = conversationMatch(answer, [
        prompt.answer ?? "",
        ...(prompt.wordId ? [wordById(prompt.wordId)?.lemma ?? ""] : []),
      ]);
    } else {
      ok = answersMatch(answer, prompt.answer ?? "");
    }

    if (prompt.wordId) await recordVocabAnswer(prompt.wordId, ok, today);
    await recordAttempt({
      sessionId,
      promptType: prompt.kind,
      promptId: prompt.id,
      userAnswer: answer,
      correct: ok,
      feedback: { en: prompt.explainEn, ur: prompt.explainUr },
    });

    if (opts?.test) {
      setScores((s) => ({
        ...s,
        testCorrect: s.testCorrect + (ok ? 1 : 0),
        testTotal: s.testTotal + 1,
      }));
    }
    if (opts?.exercise) {
      setScores((s) => ({
        ...s,
        exerciseCorrect: s.exerciseCorrect + (ok ? 1 : 0),
        exerciseTotal: s.exerciseTotal + 1,
        grammar: prompt.id.startsWith("gram_")
          ? s.grammar + (ok ? 10 : 0)
          : s.grammar,
      }));
    }

    setFeedback({
      ok,
      text: ok
        ? `${t("german.correct")} — ${prompt.explainEn} / ${prompt.explainUr}`
        : `${t("german.incorrect")}: ${prompt.nativeDe ?? prompt.answer}. ${prompt.explainEn} — ${prompt.explainUr}`,
    });
  }

  async function finishLesson() {
    const testPct = percent(scores.testCorrect, Math.max(1, scores.testTotal));
    const exercisePct = percent(scores.exerciseCorrect, Math.max(1, scores.exerciseTotal));
    await setGrammarProgress(
      lesson.grammarTopic.id,
      Math.max(testPct, exercisePct, scores.grammar || 60),
    );
    await saveSession({
      id: sessionId,
      dateKey: today,
      phasesJson: JSON.stringify({ ...phasesDone, summary: true }),
      vocabScore: scores.vocab,
      grammarScore: Math.max(testPct, exercisePct),
      testScore: testPct,
      streakEligible: true,
      completed: true,
    });

    const alreadyLinked = plannerTasks.some(
      (task) => task.sourceType === "german" && task.sourceId === sessionId,
    );
    if (!alreadyLinked) {
      await addTask({
        title: `German lesson — ${lesson.grammarTopic.titleEn}`,
        categoryKey: "german",
        date: today,
        priority: "medium",
        status: "completed",
        description: `${lesson.newWords.length} new words · test ${testPct}%`,
        startTime: "",
        endTime: "",
        durationMinutes: "45",
        location: "",
        notes: `Topics: ${lesson.newWords.map((w) => w.lemma).slice(0, 5).join(", ")}`,
        url: "",
        subtasks: [],
        reminders: [],
        recurrence: { kind: "none" },
      });
      // Patch source link on the newly added task via store update if available
      const { tasks, updateTask } = usePlannerStore.getState();
      const created = tasks.find(
        (task) =>
          task.categoryKey === "german" &&
          task.date === today &&
          task.title.includes(lesson.grammarTopic.titleEn),
      );
      if (created) {
        await updateTask(created.id, {
          sourceType: "german",
          sourceId: sessionId,
          status: "completed",
          completedAt: new Date().toISOString(),
        });
      }
    }
  }

  return (
    <div className="planner-page stack german-lesson">
      <div className="german-progress" aria-label={t("german.phase", { phase: t(`german.phases.${phase}`), step: phaseIndex + 1, total: PHASES.length })}>
        <div className="german-progress__meta">
          <span className="german-progress__phase">{t(`german.phases.${phase}`)}</span>
          <span className="german-progress__step">
            {phaseIndex + 1}/{PHASES.length}
          </span>
        </div>
        <div className="german-progress__track" role="progressbar" aria-valuemin={1} aria-valuemax={PHASES.length} aria-valuenow={phaseIndex + 1}>
          <div className="german-progress__fill" style={{ width: `${((phaseIndex + 1) / PHASES.length) * 100}%` }} />
        </div>
        <ol className="german-progress__dots">
          {PHASES.map((p, i) => (
            <li key={p} className={i < phaseIndex ? "is-done" : i === phaseIndex ? "is-current" : ""} title={t(`german.phases.${p}`)} />
          ))}
        </ol>
      </div>

      {phase === "revision" ? (
        <section className="planner-panel rise german-lesson__panel">
          <h2 className="planner-panel__title">{t("german.phases.revision")}</h2>
          <p className="type-caption german-lesson__hint">{t("german.revisionHint")}</p>
          {lesson.revisionWordIds.length === 0 ? (
            <p className="planner-empty">{t("german.noRevision")}</p>
          ) : (
            <ul className="german-word-list">
              {lesson.revisionWordIds.map((id) => {
                const w = wordById(id);
                if (!w) return null;
                return (
                  <li key={id} className="german-word-card">
                    <div className="german-word-card__main">
                      <strong className="german-word-card__de">
                        {w.article ? <span className="german-word-card__article">{w.article}</span> : null}
                        {w.lemma}
                      </strong>
                      <span className="german-word-card__en">{w.english}</span>
                      <span className="german-word-card__ur" dir="rtl">
                        {w.urdu}
                      </span>
                    </div>
                    <SpeakButton text={`${w.article ?? ""} ${w.lemma}`} label={t("german.listen")} />
                  </li>
                );
              })}
            </ul>
          )}
          <button type="button" className="ui-btn ui-btn--primary ui-btn--block" onClick={nextPhase}>
            {t("german.continue")}
          </button>
        </section>
      ) : null}

      {phase === "vocab" ? (
        <section className="planner-panel rise german-lesson__panel">
          <div className="planner-panel__head">
            <h2 className="planner-panel__title">{t("german.phases.vocab")}</h2>
            <span className="type-caption">
              {wordIndex + 1}/{lesson.newWords.length}
            </span>
          </div>
          {(() => {
            const w = lesson.newWords[wordIndex];
            if (!w) return null;
            return (
              <div className="stack german-vocab-focus">
                <div className="german-vocab-focus__hero">
                  <p className="german-vocab-focus__lemma">
                    {w.article ? <span className="german-word-card__article">{w.article}</span> : null}
                    {w.lemma}
                  </p>
                  <SpeakButton
                    text={`${w.article ?? ""} ${w.lemma}. ${w.exampleDe}`}
                    label={t("german.listen")}
                    className="speak-btn--lg"
                  />
                </div>
                <p className="german-vocab-focus__en">{w.english}</p>
                <p className="german-vocab-focus__ur" dir="rtl">
                  {w.urdu}
                </p>
                <p className="type-caption german-vocab-focus__ipa">{w.pronunciation}</p>
                {w.plural ? <p className="type-caption">Plural: {w.plural}</p> : null}
                <blockquote className="german-example">
                  <p>{w.exampleDe}</p>
                  <p className="type-caption">{w.exampleEn}</p>
                  <p className="type-caption" dir="rtl">
                    {w.exampleUr}
                  </p>
                </blockquote>
                <button
                  type="button"
                  className="ui-btn ui-btn--primary ui-btn--block"
                  onClick={() => {
                    void ensureIntroduced();
                    if (wordIndex + 1 >= lesson.newWords.length) {
                      setScores((s) => ({ ...s, vocab: lesson.newWords.length }));
                      nextPhase();
                    } else setWordIndex((i) => i + 1);
                  }}
                >
                  {wordIndex + 1 >= lesson.newWords.length ? t("german.continue") : t("german.nextWord")}
                </button>
              </div>
            );
          })()}
        </section>
      ) : null}

      {phase === "grammar" ? (
        <section className="planner-panel rise stack german-lesson__panel">
          <h2 className="planner-panel__title">{lesson.grammarTopic.titleEn}</h2>
          <p className="type-caption" dir="rtl">
            {lesson.grammarTopic.titleUr}
          </p>
          <p>{lesson.grammarTopic.explainEn}</p>
          <p dir="rtl">{lesson.grammarTopic.explainUr}</p>
          <p className="type-caption">{lesson.grammarTopic.structureNoteEn}</p>
          <ul className="german-word-list">
            {lesson.grammarTopic.examples.map((ex) => (
              <li key={ex.de} className="german-word-card">
                <div className="german-word-card__main">
                  <strong className="german-word-card__de">{ex.de}</strong>
                  <span className="german-word-card__en">{ex.en}</span>
                  <span className="german-word-card__ur" dir="rtl">
                    {ex.ur}
                  </span>
                </div>
                <SpeakButton text={ex.de} label={t("german.listen")} />
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="ui-btn ui-btn--primary ui-btn--block"
            onClick={() => {
              setScores((s) => ({ ...s, grammar: 70 }));
              nextPhase();
            }}
          >
            {t("german.continue")}
          </button>
        </section>
      ) : null}

      {phase === "conversation" ? (
        <section className="planner-panel rise stack german-lesson__panel">
          <h2 className="planner-panel__title">{lesson.conversation.titleEn}</h2>
          <p className="type-caption" dir="rtl">
            {lesson.conversation.titleUr}
          </p>
          <p className="type-caption">{lesson.conversation.settingEn}</p>
          {(() => {
            const p = lesson.conversation.prompts[convoIndex];
            if (!p) return null;
            return (
              <>
                <div className="german-chat-bubble">
                  <div className="german-chat-bubble__head">
                    <span>{t("german.partner")}</span>
                    <SpeakButton text={p.npcDe} label={t("german.listen")} />
                  </div>
                  <p className="german-chat-bubble__text">{p.npcDe}</p>
                </div>
                <p className="type-caption">{p.hintEn}</p>
                <p className="type-caption" dir="rtl">
                  {p.hintUr}
                </p>
                <Field label={t("german.replyGerman")}>
                  <TextInput value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={Boolean(feedback)} />
                </Field>
                {feedback ? (
                  <p className={`german-feedback${feedback.ok ? " is-ok" : " is-bad"}`}>{feedback.text}</p>
                ) : null}
                <button
                  type="button"
                  className="ui-btn ui-btn--primary ui-btn--block"
                  disabled={!feedback && !answer.trim()}
                  onClick={() => {
                    if (feedback) {
                      setFeedback(null);
                      setAnswer("");
                      if (convoIndex + 1 >= lesson.conversation.prompts.length) nextPhase();
                      else setConvoIndex((i) => i + 1);
                      return;
                    }
                    const ok = conversationMatch(answer, p.accepted);
                    void recordAttempt({
                      sessionId,
                      promptType: "conversation",
                      promptId: p.id,
                      userAnswer: answer,
                      correct: ok,
                      feedback: { en: p.feedbackEn, ur: p.feedbackUr },
                    });
                    setFeedback({
                      ok,
                      text: ok
                        ? `${t("german.correct")} — ${p.nativeDe}. ${p.feedbackEn} / ${p.feedbackUr}`
                        : `${t("german.incorrect")}. Native: ${p.nativeDe}. ${p.feedbackEn} — ${p.feedbackUr}`,
                    });
                  }}
                >
                  {feedback ? t("german.nextQuestion") : t("german.check")}
                </button>
              </>
            );
          })()}
        </section>
      ) : null}

      {phase === "exercises" || phase === "test" ? (
        <section className="planner-panel rise stack german-lesson__panel">
          <div className="planner-panel__head">
            <h2 className="planner-panel__title">
              {phase === "test" ? t("german.phases.test") : t("german.phases.exercises")}
            </h2>
            <span className="type-caption">
              {promptIndex + 1}/{(phase === "test" ? lesson.test : lesson.exercises).length}
            </span>
          </div>
          {(() => {
            const list = phase === "test" ? lesson.test : lesson.exercises;
            const prompt = list[promptIndex];
            if (!prompt) return null;
            return (
              <>
                <p className="german-prompt">{prompt.prompt}</p>
                {prompt.promptUr ? (
                  <p className="type-caption" dir="rtl">
                    {prompt.promptUr}
                  </p>
                ) : null}
                {"options" in prompt && prompt.options ? (
                  <div className="german-options">
                    {prompt.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`german-option${answer === opt ? " is-selected" : ""}`}
                        disabled={Boolean(feedback)}
                        onClick={() => setAnswer(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <Field label={t("german.yourAnswer")}>
                    <TextInput value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={Boolean(feedback)} />
                  </Field>
                )}
                {feedback ? (
                  <p className={`german-feedback${feedback.ok ? " is-ok" : " is-bad"}`}>{feedback.text}</p>
                ) : null}
                <button
                  type="button"
                  className="ui-btn ui-btn--primary ui-btn--block"
                  disabled={!feedback && !answer.trim()}
                  onClick={() =>
                    void checkPrompt(prompt, {
                      test: phase === "test",
                      exercise: phase === "exercises",
                    })
                  }
                >
                  {feedback ? t("german.nextQuestion") : t("german.check")}
                </button>
              </>
            );
          })()}
        </section>
      ) : null}

      {phase === "summary" ? (
        <section className="planner-panel rise stack german-lesson__panel">
          <h2 className="planner-panel__title">{t("german.phases.summary")}</h2>
          <div className="german-summary-stats">
            <div>
              <span className="type-caption">{t("german.summaryTestLabel")}</span>
              <strong>{percent(scores.testCorrect, Math.max(1, scores.testTotal))}%</strong>
            </div>
            <div>
              <span className="type-caption">{t("german.wordsLabel")}</span>
              <strong>{lesson.newWords.length}</strong>
            </div>
          </div>
          <p>{t("german.summaryGrammar", { topic: lesson.grammarTopic.titleEn })}</p>
          <button
            type="button"
            className="ui-btn ui-btn--primary ui-btn--block"
            disabled={Boolean(phasesDone.summary)}
            onClick={() => {
              void finishLesson().then(() => setPhasesDone((p) => ({ ...p, summary: true })));
            }}
          >
            {phasesDone.summary ? t("german.saved") : t("german.saveProgress")}
          </button>
          {phasesDone.summary ? (
            <Link href="/german" className="ui-btn ui-btn--ghost ui-btn--block">
              {t("german.backHome")}
            </Link>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
