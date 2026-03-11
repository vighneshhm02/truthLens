import React, { useEffect, useRef, useState } from "react";

/**
 * Animated circular credibility meter built with pure SVG.
 * score: 0–100 (credibility percentage)
 * verdict: "REAL" | "FAKE" | "UNCERTAIN"
 */

const RADIUS = 70;
const STROKE_WIDTH = 10;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function getColor(score) {
  if (score >= 70) return { stroke: "#10b981", text: "text-emerald-400", glow: "#10b98140" }; // green
  if (score >= 40) return { stroke: "#f59e0b", text: "text-amber-400",   glow: "#f59e0b40" }; // amber
  return               { stroke: "#ef4444", text: "text-red-400",    glow: "#ef444440" }; // red
}

function getVerdictLabel(verdict) {
  switch (verdict) {
    case "REAL":      return { label: "REAL",      cls: "badge-real"      };
    case "FAKE":      return { label: "FAKE",      cls: "badge-fake"      };
    case "UNCERTAIN": return { label: "UNCERTAIN", cls: "badge-uncertain" };
    default:          return { label: verdict,     cls: "badge-uncertain" };
  }
}

export default function CredibilityMeter({ score, verdict }) {
  const [displayScore, setDisplayScore] = useState(0);
  const animRef = useRef(null);
  const startTimeRef = useRef(null);
  const DURATION = 1200; // ms

  // Animate score counter on mount / score change
  useEffect(() => {
    const target = score;
    startTimeRef.current = null;

    const step = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / DURATION, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * target));
      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      }
    };

    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [score]);

  const { stroke, text, glow } = getColor(score);
  const { label, cls } = getVerdictLabel(verdict);

  // stroke-dashoffset: full = CIRCUMFERENCE (empty), 0 = full circle
  const offset = CIRCUMFERENCE - (displayScore / 100) * CIRCUMFERENCE;

  const SIZE = (RADIUS + STROKE_WIDTH) * 2 + 4;
  const CENTER = SIZE / 2;

  return (
    <div className="card p-6 flex flex-col items-center animate-slide-up">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
        Credibility Score
      </h3>

      {/* SVG meter */}
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        {/* Glow filter */}
        <svg width={SIZE} height={SIZE} className="absolute inset-0" aria-hidden="true">
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>

        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Credibility score: ${score}%`}
        >
          {/* Background track */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="#374151"
            strokeWidth={STROKE_WIDTH}
          />

          {/* Score arc */}
          <circle
            className="meter-circle"
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke={stroke}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
            style={{
              filter: `drop-shadow(0 0 8px ${glow})`,
              transition: "stroke-dashoffset 0.05s linear, stroke 0.4s ease",
            }}
          />

          {/* Score text */}
          <text
            x={CENTER}
            y={CENTER - 8}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="28"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
            fill={stroke}
          >
            {displayScore}%
          </text>

          {/* Label under score */}
          <text
            x={CENTER}
            y={CENTER + 20}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontWeight="500"
            fontFamily="Inter, system-ui, sans-serif"
            fill="#9ca3af"
          >
            credibility
          </text>
        </svg>
      </div>

      {/* Verdict badge */}
      <div className="mt-4">
        <span className={cls}>
          {label === "REAL" && (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {label === "FAKE" && (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
          {label === "UNCERTAIN" && (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M12 3a9 9 0 100 18 9 9 0 000-18z" />
            </svg>
          )}
          {label}
        </span>
      </div>

      {/* Scale legend */}
      <div className="mt-5 w-full">
        <div className="flex justify-between text-xs text-gray-500 mb-1.5">
          <span>Fake</span>
          <span>Uncertain</span>
          <span>Real</span>
        </div>
        <div className="relative h-2 rounded-full overflow-hidden bg-gray-700">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-1000"
            style={{
              width: `${displayScore}%`,
              background: `linear-gradient(to right, #ef4444, #f59e0b, #10b981)`,
            }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>0%</span>
          <span>40%</span>
          <span>70%</span>
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
