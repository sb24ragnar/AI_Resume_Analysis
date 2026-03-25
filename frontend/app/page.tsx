"use client";

import { FormEvent, useState } from "react";
import {
  generateCVSuggestions,
  generateInterviewPrep,
  scoreCVAgainstJD,
} from "./lib/api";

type MatchItem = {
  requirement_text: string;
  match_status: string;
  similarity_score: number;
  matched_chunk_id?: string | null;
  matched_chunk_index?: number | null;
  section_name?: string | null;
  evidence_text?: string | null;
};

type AnalysisResponse = {
  cv_document_id: string;
  jd_document_id: string;
  total_requirements: number;
  matched_count: number;
  partial_count: number;
  missing_count: number;
  overall_score: number;
  matches: MatchItem[];
};

type InterviewQuestion = {
  question: string;
  category: string;
  why_likely: string;
  answer_guidance: string;
};

type InterviewPrepResponse = {
  cv_document_id: string;
  jd_document_id: string;
  questions: InterviewQuestion[];
};

type BulletSuggestion = {
  original_text: string;
  improved_text: string;
  reason: string;
};

type CVSuggestionsResponse = {
  cv_document_id: string;
  jd_document_id: string;
  summary_suggestion: string;
  missing_skills: string[];
  bullet_suggestions: BulletSuggestion[];
};

export default function Home() {
  const [cvDocumentId, setCvDocumentId] = useState("");
  const [jdDocumentId, setJdDocumentId] = useState("");

  const [loadingScore, setLoadingScore] = useState(false);
  const [loadingInterview, setLoadingInterview] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const [error, setError] = useState("");
  const [scoreResult, setScoreResult] = useState<AnalysisResponse | null>(null);
  const [interviewResult, setInterviewResult] =
    useState<InterviewPrepResponse | null>(null);
  const [suggestionsResult, setSuggestionsResult] =
    useState<CVSuggestionsResponse | null>(null);

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoadingScore(true);
    setError("");
    setScoreResult(null);

    try {
      const data = await scoreCVAgainstJD(cvDocumentId, jdDocumentId);
      setScoreResult(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setLoadingScore(false);
    }
  }

  async function handleInterviewPrep() {
    setLoadingInterview(true);
    setError("");

    try {
      const data = await generateInterviewPrep(cvDocumentId, jdDocumentId);
      setInterviewResult(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate interview prep.";
      setError(message);
    } finally {
      setLoadingInterview(false);
    }
  }

  async function handleCVSuggestions() {
    setLoadingSuggestions(true);
    setError("");

    try {
      const data = await generateCVSuggestions(cvDocumentId, jdDocumentId);
      setSuggestionsResult(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate CV suggestions.";
      setError(message);
    } finally {
      setLoadingSuggestions(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10">
          <h1 className="text-4xl font-bold">Graduate Job Match AI</h1>
          <p className="mt-3 text-slate-300">
            Compare a CV against a job description, generate interview prep, and
            improve CV content.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
          <h2 className="mb-4 text-2xl font-semibold">Run Analysis</h2>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                CV Document ID
              </label>
              <input
                type="text"
                value={cvDocumentId}
                onChange={(e) => setCvDocumentId(e.target.value)}
                placeholder="Enter CV document ID"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-slate-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                JD Document ID
              </label>
              <input
                type="text"
                value={jdDocumentId}
                onChange={(e) => setJdDocumentId(e.target.value)}
                placeholder="Enter JD document ID"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-slate-500"
                required
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={loadingScore}
                className="rounded-xl bg-white px-5 py-3 font-semibold text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingScore ? "Analyzing..." : "Analyze Match"}
              </button>

              <button
                type="button"
                onClick={handleInterviewPrep}
                disabled={loadingInterview}
                className="rounded-xl border border-slate-600 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingInterview ? "Generating..." : "Generate Interview Prep"}
              </button>

              <button
                type="button"
                onClick={handleCVSuggestions}
                disabled={loadingSuggestions}
                className="rounded-xl border border-slate-600 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingSuggestions ? "Generating..." : "Generate CV Suggestions"}
              </button>
            </div>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
              {error}
            </div>
          )}
        </section>

        {scoreResult && (
          <section className="mt-8 space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Overall Score</p>
                <p className="mt-2 text-3xl font-bold">{scoreResult.overall_score}%</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Matched</p>
                <p className="mt-2 text-3xl font-bold">{scoreResult.matched_count}</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Partial</p>
                <p className="mt-2 text-3xl font-bold">{scoreResult.partial_count}</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <p className="text-sm text-slate-400">Missing</p>
                <p className="mt-2 text-3xl font-bold">{scoreResult.missing_count}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-4 text-2xl font-semibold">Requirement Matches</h2>

              <div className="space-y-4">
                {scoreResult.matches.map((match, index) => (
                  <div
                    key={`${match.requirement_text}-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                  >
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <p className="font-semibold text-white">
                        {match.requirement_text}
                      </p>
                      <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
                        {match.match_status} •{" "}
                        {Math.round(match.similarity_score * 100)}%
                      </span>
                    </div>

                    {match.section_name && (
                      <p className="mt-3 text-sm text-slate-400">
                        Section: {match.section_name}
                      </p>
                    )}

                    {match.evidence_text && (
                      <p className="mt-3 text-sm leading-6 text-slate-300">
                        {match.evidence_text}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {interviewResult && (
          <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-2xl font-semibold">Interview Prep</h2>

            <div className="space-y-4">
              {interviewResult.questions.map((item, index) => (
                <div
                  key={`${item.question}-${index}`}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-white">{item.question}</p>
                    <span className="rounded-full border border-slate-700 px-3 py-1 text-xs uppercase tracking-wide text-slate-300">
                      {item.category}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-400">
                    <span className="font-medium text-slate-300">Why likely:</span>{" "}
                    {item.why_likely}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    <span className="font-medium text-slate-200">
                      Answer guidance:
                    </span>{" "}
                    {item.answer_guidance}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {suggestionsResult && (
          <section className="mt-8 space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-4 text-2xl font-semibold">Summary Suggestion</h2>
              <p className="leading-7 text-slate-300">
                {suggestionsResult.summary_suggestion}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-4 text-2xl font-semibold">Missing Skills / Gaps</h2>

              <div className="flex flex-wrap gap-3">
                {suggestionsResult.missing_skills.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
                    className="rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-4 text-2xl font-semibold">Bullet Suggestions</h2>

              <div className="space-y-4">
                {suggestionsResult.bullet_suggestions.map((item, index) => (
                  <div
                    key={`${item.original_text}-${index}`}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                  >
                    <p className="text-sm text-slate-400">Original</p>
                    <p className="mt-1 text-slate-300">{item.original_text}</p>

                    <p className="mt-4 text-sm text-slate-400">Improved</p>
                    <p className="mt-1 text-white">{item.improved_text}</p>

                    <p className="mt-4 text-sm text-slate-400">Why this is better</p>
                    <p className="mt-1 text-slate-300">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}