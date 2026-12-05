import { useEffect, useState } from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useSummoning } from "@/hooks/useSummoning";
import { X } from "lucide-react";

const logStatuses = [
  "READING THE LOG*",
  "NAMING THE VISITORS*",
  "LISTENING FOR KNOCKS*",
  "TRACING THE HAUNTING*",
];

const stellarStatuses = [
  "READING THE LEDGER*",
  "FOLLOWING THE PAYMENTS*",
  "COUNTING THE KNOCKS*",
  "TRACING THE HAUNTING*",
];

export function SummoningOverlay() {
  const { result, cancel } = useAnalysis();
  const { shouldShow, shouldExpand } = useSummoning();
  const [statusIndex, setStatusIndex] = useState(0);

  // Detect if this is a Stellar request
  const isStellar =
    result?.source?.kind === "stellar" || result?.scenario === "stellar_demo";
  const statuses = isStellar ? stellarStatuses : logStatuses;

  useEffect(() => {
    if (!shouldShow) return;

    const interval = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % statuses.length);
    }, 650);

    return () => clearInterval(interval);
  }, [shouldShow]);

  if (!shouldShow) return null;

  const isReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const displayName = result?.fileName || result?.scenario || "Demo";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="relative flex flex-col items-center gap-6">
        {/* Pulsing ring */}
        <div className="relative h-32 w-32">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r="50"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-hairline"
            />
            <circle
              cx="64"
              cy="64"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="text-hairline"
            />
            <circle
              cx="64"
              cy="64"
              r="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className={`text-accent transition-all duration-500 ${shouldExpand ? "opacity-0" : "opacity-100"}`}
              style={
                isReducedMotion
                  ? {}
                  : {
                      animation: `pulse 2s cubic-bezier(0.2, 0.7, 0.1, 1) infinite`,
                    }
              }
            />
          </svg>

          {/* Orbiting dust points */}
          {!isReducedMotion &&
            [0, 90, 180, 270].map((angle) => (
              <div
                key={angle}
                className="absolute h-1 w-1 rounded-full bg-accent"
                style={{
                  left: "50%",
                  top: "50%",
                  transform: `rotate(${angle}deg) translateY(-55px)`,
                  animation: `orbit 4s linear infinite`,
                  animationDelay: `${angle / 90}s`,
                }}
              />
            ))}
        </div>

        {/* Progress line */}
        <div className="hairline h-px w-24 bg-gradient-to-r from-transparent via-accent to-transparent" />

        {/* Status text */}
        <div className="min-h-8 text-center" role="status" aria-live="polite">
          <div className="font-mono text-sm text-text-dim">
            {statuses[statusIndex]}
          </div>
          <div className="mt-2 font-mono text-xs text-text-dim">
            {displayName}
          </div>
        </div>

        {/* Cancel button */}
        <button
          onClick={cancel}
          aria-label="Cancel analysis"
          className="mt-4 rounded-lg p-2 transition-colors hover:bg-glass"
        >
          <X size={16} className="text-text-dim" />
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0% { r: 30; opacity: 1; }
          100% { r: 50; opacity: 0; }
        }
        @keyframes orbit {
          0% { transform: rotate(0deg) translateY(-55px); }
          100% { transform: rotate(360deg) translateY(-55px); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes pulse { 0%, 100% { r: 30; opacity: 1; } }
          @keyframes orbit { 0%, 100% { transform: rotate(0deg) translateY(-55px); } }
        }
      `}</style>
    </div>
  );
}
