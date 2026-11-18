"use client";

export function ScoreRing({
  score,
  highlight = false,
}: {
  score: number;
  highlight?: boolean;
}) {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference * (1 - clamped / 100);
  const arcColor =
    highlight || clamped >= 70
      ? "text-[#0A7C52] dark:text-emerald-400"
      : clamped >= 50
        ? "text-[#0B5FD0] dark:text-blue-400"
        : "text-amber-600 dark:text-amber-400";

  return (
    <div
      data-slot="score-ring"
      className="relative flex size-12 shrink-0 items-center justify-center"
      aria-label={`Pontuação ${score.toFixed(1)} de 100`}
    >
      <svg viewBox="0 0 44 44" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-border"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={arcColor}
        />
      </svg>
      <span
        className={`absolute text-[0.5625rem] font-black tabular-nums retro ${
          highlight ? "text-[#0A7C52] dark:text-emerald-400" : "text-foreground"
        }`}
      >
        {score.toFixed(1)}
      </span>
    </div>
  );
}
