import React, { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Lightbulb,
  AlertOctagon,
} from "lucide-react";
import CredibilityMeter from "./CredibilityMeter";

function VerdictIcon({ verdict, size = 20 }) {
  if (verdict === "REAL")
    return <CheckCircle2 size={size} className="text-emerald-400" />;
  if (verdict === "FAKE")
    return <XCircle size={size} className="text-red-400" />;
  return <AlertTriangle size={size} className="text-amber-400" />;
}

export default function ResultCard({ result, onCopy }) {
  const [showAllSentences, setShowAllSentences] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSentenceScores, setShowSentenceScores] = useState(false);

  if (!result) return null;

  const {
    verdict,
    score,
    explanation,
    highlighted_sentences = [],
    sentence_scores = [],
    processing_time,
    input_type,
  } = result;

  const displayedSentences = showAllSentences
    ? highlighted_sentences
    : highlighted_sentences.slice(0, 3);

  const handleCopy = async () => {
    const text = `TruthLens Analysis Result\n\nVerdict: ${verdict}\nCredibility Score: ${score}%\n\nExplanation:\n${explanation}\n\nSuspicious Sentences (${highlighted_sentences.length}):\n${highlighted_sentences.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (onCopy) onCopy();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback for insecure contexts
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const verdictColorMap = {
    REAL:      "border-emerald-500/30 bg-emerald-500/5",
    FAKE:      "border-red-500/30 bg-red-500/5",
    UNCERTAIN: "border-amber-500/30 bg-amber-500/5",
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header row */}
      <div className={`card p-5 border ${verdictColorMap[verdict] || ""}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <VerdictIcon verdict={verdict} size={28} />
            <div>
              <h2 className="text-xl font-bold text-gray-100">
                {verdict === "REAL" && "Likely Real News"}
                {verdict === "FAKE" && "Likely Fake News"}
                {verdict === "UNCERTAIN" && "Uncertain – Needs Review"}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                {processing_time && (
                  <span className="flex items-center gap-1">
                    <Clock size={11} />
                    {processing_time}
                  </span>
                )}
                {input_type && (
                  <span className="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                    via {input_type}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Copy button */}
          <button
            onClick={handleCopy}
            className="btn-ghost text-xs py-1.5 px-3 flex-shrink-0"
            title="Copy result to clipboard"
          >
            {copied ? (
              <>
                <Check size={13} className="text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Score meter + explanation side-by-side on desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CredibilityMeter score={score} verdict={verdict} />

        {/* Explanation */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb size={16} className="text-primary-400 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
              AI Explanation
            </h3>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed">{explanation}</p>

          {/* Sentence stats */}
          {sentence_scores.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                {
                  label: "Sentences",
                  value: sentence_scores.length,
                  color: "text-gray-300",
                },
                {
                  label: "Suspicious",
                  value: highlighted_sentences.length,
                  color: "text-red-400",
                },
                {
                  label: "Clean",
                  value: sentence_scores.length - highlighted_sentences.length,
                  color: "text-emerald-400",
                },
              ].map(({ label, value, color }) => (
                <div
                  key={label}
                  className="rounded-lg bg-gray-800/60 p-2.5 text-center border border-gray-700/50"
                >
                  <div className={`text-lg font-bold ${color}`}>{value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Suspicious sentences */}
      {highlighted_sentences.length > 0 ? (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertOctagon size={16} className="text-red-400 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
              Suspicious Sentences
            </h3>
            <span className="ml-auto text-xs bg-red-500/20 text-red-400 border border-red-500/30 rounded-full px-2 py-0.5">
              {highlighted_sentences.length} flagged
            </span>
          </div>

          <p className="text-xs text-gray-500 mb-3">
            These sentences showed patterns strongly associated with AI-generated or misleading content.
          </p>

          <div className="space-y-2">
            {displayedSentences.map((sentence, i) => (
              <div key={i} className="sentence-highlight">
                <span className="text-red-500/70 font-mono text-xs mr-2">#{i + 1}</span>
                {sentence}
              </div>
            ))}
          </div>

          {highlighted_sentences.length > 3 && (
            <button
              onClick={() => setShowAllSentences((p) => !p)}
              className="flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 mt-3 transition-colors"
            >
              {showAllSentences ? (
                <>
                  <ChevronUp size={13} /> Show less
                </>
              ) : (
                <>
                  <ChevronDown size={13} />
                  Show {highlighted_sentences.length - 3} more sentence
                  {highlighted_sentences.length - 3 !== 1 ? "s" : ""}
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <AlertOctagon size={16} className="text-gray-500 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
              Suspicious Sentences
            </h3>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            No individual sentences were flagged as suspicious. The article's language appears consistent throughout.
          </p>
        </div>
      )}

      {/* Detailed sentence breakdown (collapsible) */}
      {sentence_scores.length > 0 && (
        <div className="card overflow-hidden">
          <button
            onClick={() => setShowSentenceScores((p) => !p)}
            className="w-full flex items-center justify-between px-5 py-3.5 text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800/50 transition-colors"
          >
            <span className="font-medium">Sentence-by-Sentence Scores</span>
            {showSentenceScores ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showSentenceScores && (
            <div className="border-t border-gray-800 divide-y divide-gray-800/60 max-h-80 overflow-y-auto">
              {sentence_scores.map((item, i) => {
                const fakePercent = Math.round(item.fake_probability * 100);
                const barColor = item.suspicious
                  ? "bg-red-500"
                  : fakePercent > 40
                  ? "bg-amber-500"
                  : "bg-emerald-500";

                return (
                  <div key={i} className="px-5 py-3">
                    <div className="flex items-start gap-2 mb-1.5">
                      <span className="text-xs text-gray-600 font-mono flex-shrink-0 mt-0.5">
                        {(i + 1).toString().padStart(2, "0")}
                      </span>
                      <p className="text-xs text-gray-300 leading-relaxed flex-1">
                        {item.sentence}
                      </p>
                      {item.suspicious && (
                        <span className="flex-shrink-0 text-xs bg-red-500/20 text-red-400 rounded px-1.5 py-0.5">
                          suspicious
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-5">
                      <div className="flex-1 h-1 rounded-full bg-gray-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                          style={{ width: `${fakePercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 w-16 text-right">
                        {fakePercent}% fake
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
