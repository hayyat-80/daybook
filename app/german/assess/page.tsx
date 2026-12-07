"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Field, TextInput } from "@/components/ui/Field";
import { getPlacementQuestions } from "@/services/german/content";
import { answersMatch } from "@/services/german/scoring";
import { useCareerStore } from "@/stores/careerStore";

export default function GermanAssessPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const updateProfile = useCareerStore((s) => s.updateProfile);
  const questions = getPlacementQuestions();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [wrongAreas, setWrongAreas] = useState<string[]>([]);
  const [correctCount, setCorrectCount] = useState(0);

  const q = questions[index];
  if (!q) return null;

  function submit() {
    if (feedback) {
      const next = index + 1;
      if (next >= questions.length) {
        void finish(wrongAreas, correctCount);
        return;
      }
      setIndex(next);
      setAnswer("");
      setFeedback(null);
      return;
    }
    const ok = answersMatch(answer, q.answer) || (q.options?.includes(answer) && answer === q.answer);
    if (ok) {
      setCorrectCount((c) => c + 1);
      setFeedback(t("german.correct"));
    } else {
      setWrongAreas((w) => (w.includes(q.weakArea) ? w : [...w, q.weakArea]));
      setFeedback(
        `${t("german.incorrect")}: ${q.answer}. ${t("german.tryRemember")}`,
      );
    }
  }

  async function finish(areas: string[], correct: number) {
    await updateProfile({
      placementCompleted: true,
      weakAreas: areas,
      germanLevel: correct >= 6 ? "A1" : "A1",
    });
    router.replace("/german/lesson");
  }

  return (
    <div className="planner-page stack">
      <section className="planner-panel rise">
        <p className="type-caption">
          {t("german.assessProgress", { current: index + 1, total: questions.length })}
        </p>
        <h2 className="planner-panel__title">{q.promptEn}</h2>
        <p className="type-caption" dir="rtl">
          {q.promptUr}
        </p>
        {q.options ? (
          <div className="stack" style={{ marginTop: "0.75rem" }}>
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`ui-btn ${answer === opt ? "ui-btn--primary" : "ui-btn--ghost"}`}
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
        {feedback ? <p className={feedback.startsWith(t("german.correct")) ? "" : "text-error"}>{feedback}</p> : null}
        <button type="button" className="ui-btn ui-btn--primary" onClick={submit} disabled={!feedback && !answer.trim()}>
          {feedback
            ? index + 1 >= questions.length
              ? t("german.finishAssess")
              : t("german.nextQuestion")
            : t("german.check")}
        </button>
      </section>
    </div>
  );
}
