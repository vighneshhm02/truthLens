import React, { useState } from "react";
import { Link, FileText, AlertCircle, Loader2 } from "lucide-react";

const MAX_TEXT_LENGTH = 10000;

export default function InputPanel({ onAnalyze, loading }) {
  const [mode, setMode] = useState("text"); // "text" | "url"
  const [textValue, setTextValue] = useState("");
  const [urlValue, setUrlValue] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (mode === "text") {
      const trimmed = textValue.trim();
      if (!trimmed) {
        setError("Please paste some article text before analyzing.");
        return;
      }
      if (trimmed.length < 50) {
        setError("Article text must be at least 50 characters long.");
        return;
      }
      onAnalyze({ text: trimmed });
    } else {
      const trimmed = urlValue.trim();
      if (!trimmed) {
        setError("Please enter a URL before analyzing.");
        return;
      }
      try {
        const parsed = new URL(trimmed);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          setError("URL must start with http:// or https://");
          return;
        }
      } catch {
        setError("Please enter a valid URL (e.g. https://example.com/article).");
        return;
      }
      onAnalyze({ url: trimmed });
    }
  };

  const handleClear = () => {
    setTextValue("");
    setUrlValue("");
    setError("");
  };

  const charCount = textValue.length;
  const charOverLimit = charCount > MAX_TEXT_LENGTH;

  return (
    <div className="card p-6 animate-fade-in">
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-100 dark-exempt">
          Analyze Article
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          Paste article text or provide a URL to check its credibility
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 rounded-xl bg-gray-800/80 mb-5 border border-gray-700/50">
        <button
          type="button"
          className={`tab-btn ${mode === "text" ? "active" : ""}`}
          onClick={() => { setMode("text"); setError(""); }}
          disabled={loading}
        >
          <span className="flex items-center justify-center gap-1.5">
            <FileText size={14} />
            Paste Text
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${mode === "url" ? "active" : ""}`}
          onClick={() => { setMode("url"); setError(""); }}
          disabled={loading}
        >
          <span className="flex items-center justify-center gap-1.5">
            <Link size={14} />
            Enter URL
          </span>
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate>
        {mode === "text" ? (
          <div className="relative">
            <textarea
              className={`input-field min-h-[180px] ${charOverLimit ? "border-red-500 focus:ring-red-500" : ""}`}
              placeholder="Paste the full article text here…&#10;&#10;The more text you provide, the more accurate the analysis will be."
              value={textValue}
              onChange={(e) => {
                setTextValue(e.target.value);
                if (error) setError("");
              }}
              disabled={loading}
              maxLength={MAX_TEXT_LENGTH + 200}
              spellCheck={false}
            />
            <div
              className={`text-xs mt-1.5 text-right transition-colors ${
                charOverLimit ? "text-red-400" : "text-gray-500"
              }`}
            >
              {charCount.toLocaleString()} / {MAX_TEXT_LENGTH.toLocaleString()} chars
            </div>
          </div>
        ) : (
          <div>
            <input
              type="url"
              className={`input-field ${error && mode === "url" ? "border-red-500 focus:ring-red-500" : ""}`}
              placeholder="https://www.example.com/news/article-title"
              value={urlValue}
              onChange={(e) => {
                setUrlValue(e.target.value);
                if (error) setError("");
              }}
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-2">
              The article page will be fetched and its text extracted automatically.
            </p>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-2 mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm animate-fade-in">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-5">
          <button
            type="submit"
            className="btn-primary flex-1"
            disabled={loading || charOverLimit}
          >
            {loading ? (
              <>
                <span className="spinner" />
                Analyzing…
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                Analyze Article
              </>
            )}
          </button>

          {(textValue || urlValue) && !loading && (
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClear}
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Tips */}
      <div className="mt-5 pt-4 border-t border-gray-800">
        <p className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wider">
          Tips for best results
        </p>
        <ul className="space-y-1">
          {[
            "Paste the full article body (not just the headline)",
            "Longer articles produce more accurate credibility scores",
            "For URLs, make sure the page is publicly accessible",
          ].map((tip) => (
            <li key={tip} className="flex items-start gap-2 text-xs text-gray-500">
              <span className="text-primary-500 mt-0.5">•</span>
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
