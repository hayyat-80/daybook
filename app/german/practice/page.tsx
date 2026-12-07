"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Field, TextInput } from "@/components/ui/Field";
import { useTickingNow } from "@/hooks/usePrayerDay";
import { wordById } from "@/services/german/content";
import { buildExercises } from "@/services/german/lessonBuilder";
import { pickRevisionWordIds } from "@/services/german/srs";
import { answersMatch } from "@/services/german/scoring";
import { dateKeyFromDate } from "@/services/tracking/prayerLog";
import { useCareerStore } from "@/stores/careerStore";
import type { GermanWord } from "@/types/german";

export default function GermanPracticePage() {
  const { t } = useTranslation();
  const today = dateKeyFromDate(useTickingNow(60_000));
  const vocabProgress = useCareerStore((s) => s.vocabProgress);
  const recordVocabAnswer = useCareerStore((s) => s.recordVocabAnswer);

  const prompts = useMemo(() => {
    const ids = pickRevisionWordIds(vocabProgress, 8);
    const words = ids.map((id) => wordById(id)).filter(Boolean) as GermanWord[];
    return buildExercises(words.length ? words : []);
  }, [vocabProgress]);

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [score, setScore] = useState({ correct: 0, answered: 0 });

  if (prompts.length === 0) {
    return (
      <div className="planner-page stack">
        <section className="planner-panel rise german-lesson__panel">
          <h2 className="planner-panel__title">{t("german.extraPractice")}</h2>
          <p className="planner-empty">{t("german.practiceEmpty")}</p>
          <Link href="/german/lesson" className="ui-btn ui-btn--primary ui-btn--block">
            {t("german.startLesson")}
          </Link>
        </section>
      </div>
    );
  }

  const prompt = prompts[index % prompts.length];
  const step = (index % prompts.length) + 1;

  return (
    <div className="planner-page stack german-lesson">
      <div className="german-progress">
        <div className="german-progress__meta">
          <span className="german-progress__phase">{t("german.extraPractice")}</span>
          <span className="german-progress__step">
            {step}/{prompts.length}
            {score.answered > 0 ? ` · ${score.correct}/${score.answered}` : ""}
          </span>
        </div>
        <div
          className="german-progress__track"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={prompts.length}
          aria-valuenow={step}
        >
          <div className="german-progress__fill" style={{ width: `${(step / prompts.length) * 100}%` }} />
        </div>
      </div>

      <section className="planner-panel rise german-lesson__panel german-practice">
        <p className="german-prompt">{prompt.prompt}</p>
        {prompt.promptUr ? (
          <p className="german-practice__ur" dir="rtl">
            {prompt.promptUr}
          </p>
        ) : null}

        {prompt.options ? (
          <div className="german-options" role="listbox" aria-label={t("german.yourAnswer")}>
            {prompt.options.map((opt) => {
              const selected = answer === opt;
              const revealed = Boolean(feedback);
              const isCorrect = revealed && answersMatch(opt, prompt.answer ?? "");
              const isWrongPick = revealed && selected && !feedback?.ok;
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`german-option${selected ? " is-selected" : ""}${isCorrect ? " is-correct" : ""}${isWrongPick ? " is-wrong" : ""}`}
                  disabled={Boolean(feedback)}
                  onClick={() => setAnswer(opt)}
                >
                  <span className="german-option__label">{opt === "—" ? t("german.noArticle") : opt}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <Field label={t("german.yourAnswer")}>
            <TextInput
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={Boolean(feedback)}
              autoComplete="off"
              autoCapitalize="off"
            />
          </Field>
        )}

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
              setIndex((i) => i + 1);
              return;
            }
            const ok = answersMatch(answer, prompt.answer ?? "");
            if (prompt.wordId) void recordVocabAnswer(prompt.wordId, ok, today);
            setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), answered: s.answered + 1 }));
            setFeedback({
              ok,
              text: ok
                ? `${t("german.correct")} — ${prompt.explainEn}${prompt.explainUr ? ` / ${prompt.explainUr}` : ""}`
                : `${t("german.incorrect")}: ${prompt.answer ?? ""}. ${prompt.explainEn}${prompt.explainUr ? ` / ${prompt.explainUr}` : ""}`,
            });
          }}
        >
          {feedback ? t("german.nextQuestion") : t("german.check")}
        </button>
      </section>
    </div>
  );
}
