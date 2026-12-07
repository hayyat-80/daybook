"use client";

export function SpeakButton({
  text,
  label = "Listen",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  function speak() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }

  return (
    <button
      type="button"
      className={`speak-btn${className ? ` ${className}` : ""}`}
      onClick={speak}
      aria-label={label}
      title={label}
    >
      <span className="speak-btn__icon" aria-hidden />
      <span className="speak-btn__label">{label}</span>
    </button>
  );
}
