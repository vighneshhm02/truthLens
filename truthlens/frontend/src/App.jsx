import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import InputPanel from "./components/InputPanel";
import ResultCard from "./components/ResultCard";
import HistoryTable from "./components/HistoryTable";
import { Sun, Moon, Zap, Github } from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Apply dark/light class to body
  useEffect(() => {
    document.body.classList.toggle("light", !darkMode);
  }, [darkMode]);

  // Fetch history on mount and after each analysis
  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/history`);
      setHistory(res.data);
    } catch (err) {
      console.warn("Could not fetch history:", err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleAnalyze = async (payload) => {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await axios.post(`${API_BASE}/analyze`, payload, {
        timeout: 120_000, // 2 min — model inference can take time
      });
      setResult(res.data);
      // Refresh history after successful analysis
      fetchHistory();
    } catch (err) {
      if (err.code === "ECONNABORTED" || err.message?.includes("timeout")) {
        setError("The analysis timed out. The model may still be loading — please try again in a moment.");
      } else if (err.response) {
        const detail = err.response.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : Array.isArray(detail)
            ? detail.map((d) => d.msg).join("; ")
            : `Server error (${err.response.status}). Please try again.`
        );
      } else if (err.request) {
        setError(
          "Could not reach the backend server. Make sure it's running on http://localhost:8000"
        );
      } else {
        setError(`Unexpected error: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        darkMode ? "bg-gray-950" : "bg-gray-50"
      }`}
    >
      {/* ── Navigation bar ───────────────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-md transition-colors ${
          darkMode
            ? "bg-gray-950/80 border-gray-800"
            : "bg-white/80 border-gray-200"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center shadow-lg shadow-primary-600/30">
              <Zap size={14} fill="white" stroke="white" />
            </div>
            <span
              className={`font-bold text-lg tracking-tight ${
                darkMode ? "text-white" : "text-gray-900"
              }`}
            >
              Truth<span className="text-primary-500">Lens</span>
            </span>
            <span
              className={`hidden sm:inline text-xs px-2 py-0.5 rounded-full border font-medium ${
                darkMode
                  ? "text-gray-400 border-gray-700 bg-gray-800"
                  : "text-gray-500 border-gray-300 bg-gray-100"
              }`}
            >
              AI Fake News Detector
            </span>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className={`p-2 rounded-lg transition-colors ${
                darkMode
                  ? "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              }`}
              title="View on GitHub"
            >
              <Github size={16} />
            </a>
            <button
              onClick={() => setDarkMode((d) => !d)}
              className={`p-2 rounded-lg transition-colors ${
                darkMode
                  ? "text-gray-400 hover:text-yellow-300 hover:bg-gray-800"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              }`}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* ── Hero strip ───────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-primary-600/20 via-primary-500/10 to-transparent border-b border-primary-500/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <h1
            className={`text-2xl sm:text-3xl font-extrabold ${
              darkMode ? "text-white" : "text-gray-900"
            }`}
          >
            Detect Fake News with AI
          </h1>
          <p
            className={`mt-1 text-sm sm:text-base max-w-xl ${
              darkMode ? "text-gray-400" : "text-gray-500"
            }`}
          >
            Paste an article or enter a URL. Our AI analyzes every sentence and
            gives you a credibility score powered by{" "}
            <span className="text-primary-400 font-medium">
              roberta-base-openai-detector
            </span>
            .
          </p>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Top section: Input + Result */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Input */}
          <div>
            <InputPanel onAnalyze={handleAnalyze} loading={loading} />

            {/* Global API error */}
            {error && (
              <div className="mt-4 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm animate-fade-in flex items-start gap-2.5">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4 mt-0.5 flex-shrink-0"
                >
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Loading indicator */}
            {loading && (
              <div
                className={`mt-4 p-4 rounded-xl border border-primary-500/30 bg-primary-500/10 text-primary-300 text-sm animate-pulse-slow`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="spinner" />
                  <div>
                    <p className="font-medium">Analyzing article…</p>
                    <p className="text-xs text-primary-400/70 mt-0.5">
                      Running sentence-level AI inference. This may take 10–60 seconds
                      on first run while the model loads.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Results (only when available) */}
          <div>
            {result ? (
              <ResultCard result={result} />
            ) : !loading ? (
              /* Placeholder card */
              <div
                className={`card p-8 flex flex-col items-center justify-center text-center h-full min-h-[260px] border-dashed ${
                  darkMode ? "border-gray-700" : "border-gray-300"
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-primary-600/10 border border-primary-600/20 flex items-center justify-center mb-4">
                  <Zap size={20} className="text-primary-400" />
                </div>
                <p
                  className={`font-medium ${
                    darkMode ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Analysis results will appear here
                </p>
                <p
                  className={`text-sm mt-1.5 max-w-xs ${
                    darkMode ? "text-gray-600" : "text-gray-400"
                  }`}
                >
                  Enter article text or a URL on the left and click{" "}
                  <strong className="text-primary-400">Analyze Article</strong> to get started.
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* ── History table ─────────────────────────────────────────────── */}
        <section>
          <HistoryTable
            history={history}
            loading={historyLoading}
            onRefresh={fetchHistory}
          />
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer
        className={`mt-12 border-t py-6 text-center text-xs transition-colors ${
          darkMode
            ? "border-gray-800 text-gray-600"
            : "border-gray-200 text-gray-400"
        }`}
      >
        <p>
          TruthLens &copy; {new Date().getFullYear()} &mdash; Powered by{" "}
          <a
            href="https://huggingface.co/roberta-base-openai-detector"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-500 hover:underline"
          >
            roberta-base-openai-detector
          </a>{" "}
          &amp; FastAPI
        </p>
        <p className="mt-1 text-gray-700">
          For research and educational purposes only. AI verdicts are probabilistic,
          not definitive.
        </p>
      </footer>
    </div>
  );
}
