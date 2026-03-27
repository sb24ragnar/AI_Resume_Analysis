"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  chunkDocument,
  embedDocument,
  generateCVSuggestions,
  generateInterviewPrep,
  scoreCVAgainstJD,
  uploadCV,
  uploadJDText,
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

type ActiveTab = "overview" | "interview" | "suggestions";

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-medium transition ${
        active
          ? "bg-white text-slate-950"
          : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
      }`}
    >
      {label}
    </button>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-sm">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function MatchBadge({ status }: { status: string }) {
  const styles =
    status === "matched"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : status === "partial"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : "border-red-500/30 bg-red-500/10 text-red-300";

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${styles}`}
    >
      {status}
    </span>
  );
}

export default function Home() {
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");

  const [cvDocumentId, setCvDocumentId] = useState("");
  const [jdDocumentId, setJdDocumentId] = useState("");

  const [loadingPrepare, setLoadingPrepare] = useState(false);
  const [loadingScore, setLoadingScore] = useState(false);
  const [loadingInterview, setLoadingInterview] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");

  const [scoreResult, setScoreResult] = useState<AnalysisResponse | null>(null);
  const [interviewResult, setInterviewResult] =
    useState<InterviewPrepResponse | null>(null);
  const [suggestionsResult, setSuggestionsResult] =
    useState<CVSuggestionsResponse | null>(null);

  const hasAnyResults = useMemo(() => {
    return !!scoreResult || !!interviewResult || !!suggestionsResult;
  }, [scoreResult, interviewResult, suggestionsResult]);

  const canRunAnalysis = !!cvDocumentId && !!jdDocumentId;

  async function handlePrepareDocuments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoadingPrepare(true);
    setError("");
    setSuccessMessage("");
    setScoreResult(null);
    setInterviewResult(null);
    setSuggestionsResult(null);

    try {
      if (!cvFile) {
        throw new Error("Please select a CV file.");
      }

      if (!jdText.trim()) {
        throw new Error("Please paste a job description.");
      }

      const uploadedCV = await uploadCV(cvFile);
      const uploadedJD = await uploadJDText(jdText.trim());

      const newCvId = uploadedCV.id;
      const newJdId = uploadedJD.id;

      setCvDocumentId(newCvId);
      setJdDocumentId(newJdId);

      await chunkDocument(newCvId);
      await embedDocument(newCvId);

      setSuccessMessage(
        "Documents prepared successfully. CV uploaded, JD saved, CV chunked and embedded."
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to prepare documents.";
      setError(message);
    } finally {
      setLoadingPrepare(false);
    }
  }

  async function handleAnalyze() {
    setLoadingScore(true);
    setError("");
    setSuccessMessage("");

    try {
      if (!canRunAnalysis) {
        throw new Error("Prepare documents first or provide valid document IDs.");
      }

      const data = await scoreCVAgainstJD(cvDocumentId.trim(), jdDocumentId.trim());
      setScoreResult(data);
      setActiveTab("overview");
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
    setSuccessMessage("");

    try {
      if (!canRunAnalysis) {
        throw new Error("Prepare documents first or provide valid document IDs.");
      }

      const data = await generateInterviewPrep(
        cvDocumentId.trim(),
        jdDocumentId.trim()
      );
      setInterviewResult(data);
      setActiveTab("interview");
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
    setSuccessMessage("");

    try {
      if (!canRunAnalysis) {
        throw new Error("Prepare documents first or provide valid document IDs.");
      }

      const data = await generateCVSuggestions(
        cvDocumentId.trim(),
        jdDocumentId.trim()
      );
      setSuggestionsResult(data);
      setActiveTab("suggestions");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate CV suggestions.";
      setError(message);
    } finally {
      setLoadingSuggestions(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <header className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium uppercase tracking-[0.2em] text-slate-400">
              Portfolio Project
            </p>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
              Graduate Job Match AI
            </h1>
            <p className="mt-3 max-w-3xl text-slate-300">
              Upload a CV, paste a job description, prepare documents, and run
              end-to-end analysis from one dashboard.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-300">
            <p>
              <span className="font-semibold text-white">Current stage:</span>{" "}
              Part 8.1 — End-to-end integration
            </p>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
            <h2 className="text-2xl font-semibold">Prepare Documents</h2>
            <p className="mt-2 text-sm text-slate-400">
              Upload a CV and paste a job description. The app will store both,
              then chunk and embed the CV automatically.
            </p>

            <form onSubmit={handlePrepareDocuments} className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  CV File
                </label>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition file:mr-4 file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:font-medium file:text-slate-950"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Job Description
                </label>
                <textarea
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste the job description here"
                  rows={8}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-slate-500"
                />
              </div>

              <button
                type="submit"
                disabled={loadingPrepare}
                className="rounded-2xl bg-white px-5 py-3 font-semibold text-slate-950 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingPrepare ? "Preparing..." : "Prepare Documents"}
              </button>
            </form>

            {error && (
              <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                {successMessage}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6">
            <h2 className="text-2xl font-semibold">Prepared IDs</h2>
            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-slate-400">CV Document ID</p>
                <p className="mt-2 break-all text-slate-200">
                  {cvDocumentId || "Not generated yet"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4">
                <p className="text-slate-400">JD Document ID</p>
                <p className="mt-2 break-all text-slate-200">
                  {jdDocumentId || "Not generated yet"}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loadingScore || !canRunAnalysis}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingScore ? "Analyzing..." : "Analyze Match"}
              </button>

              <button
                type="button"
                onClick={handleInterviewPrep}
                disabled={loadingInterview || !canRunAnalysis}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingInterview ? "Generating..." : "Interview Prep"}
              </button>

              <button
                type="button"
                onClick={handleCVSuggestions}
                disabled={loadingSuggestions || !canRunAnalysis}
                className="rounded-2xl border border-slate-700 bg-slate-950 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingSuggestions ? "Generating..." : "CV Suggestions"}
              </button>
            </div>
          </div>
        </section>

        <section className="mt-8 flex flex-wrap gap-3">
          <TabButton
            label="Overview"
            active={activeTab === "overview"}
            onClick={() => setActiveTab("overview")}
          />
          <TabButton
            label="Interview Prep"
            active={activeTab === "interview"}
            onClick={() => setActiveTab("interview")}
          />
          <TabButton
            label="CV Suggestions"
            active={activeTab === "suggestions"}
            onClick={() => setActiveTab("suggestions")}
          />
        </section>

        {!hasAnyResults && (
          <section className="mt-8 rounded-3xl border border-dashed border-slate-800 bg-slate-900/60 p-10 text-center">
            <h3 className="text-2xl font-semibold">No analysis results yet</h3>
            <p className="mt-3 text-slate-400">
              Prepare the documents first, then run one of the analysis actions.
            </p>
          </section>
        )}

        {activeTab === "overview" && scoreResult && (
          <section className="mt-8 space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <StatCard label="Overall Score" value={`${scoreResult.overall_score}%`} />
              <StatCard label="Matched" value={scoreResult.matched_count} />
              <StatCard label="Partial" value={scoreResult.partial_count} />
              <StatCard label="Missing" value={scoreResult.missing_count} />
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-2xl font-semibold">Requirement Matches</h2>
              <div className="mt-6 space-y-4">
                {scoreResult.matches.map((match, index) => (
                  <div
                    key={`${match.requirement_text}-${index}`}
                    className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="max-w-3xl">
                        <p className="font-semibold text-white">
                          {match.requirement_text}
                        </p>
                        {match.section_name && (
                          <p className="mt-2 text-sm text-slate-400">
                            Matched section: {match.section_name}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <MatchBadge status={match.match_status} />
                        <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
                          {Math.round(match.similarity_score * 100)}%
                        </span>
                      </div>
                    </div>

                    {match.evidence_text && (
                      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Supporting Evidence
                        </p>
                        <p className="text-sm leading-7 text-slate-300">
                          {match.evidence_text}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === "interview" && interviewResult && (
          <section className="mt-8 rounded-3xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-2xl font-semibold">Interview Prep</h2>
            <div className="mt-6 space-y-4">
              {interviewResult.questions.map((item, index) => (
                <div
                  key={`${item.question}-${index}`}
                  className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <p className="max-w-3xl font-semibold text-white">
                      {item.question}
                    </p>
                    <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-300">
                      {item.category}
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-400">
                    <span className="font-medium text-slate-300">Why likely:</span>{" "}
                    {item.why_likely}
                  </p>

                  <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Answer Guidance
                    </p>
                    <p className="text-sm leading-7 text-slate-300">
                      {item.answer_guidance}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "suggestions" && suggestionsResult && (
          <section className="mt-8 space-y-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-2xl font-semibold">Summary Suggestion</h2>
              <p className="mt-4 leading-7 text-slate-300">
                {suggestionsResult.summary_suggestion}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-2xl font-semibold">Missing Skills / Gaps</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {suggestionsResult.missing_skills.length > 0 ? (
                  suggestionsResult.missing_skills.map((skill, index) => (
                    <span
                      key={`${skill}-${index}`}
                      className="rounded-full border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-300"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">No explicit gaps returned.</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-2xl font-semibold">Bullet Suggestions</h2>
              <div className="mt-6 space-y-4">
                {suggestionsResult.bullet_suggestions.map((item, index) => (
                  <div
                    key={`${item.original_text}-${index}`}
                    className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                  >
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Original
                        </p>
                        <p className="mt-2 text-sm leading-7 text-slate-300">
                          {item.original_text}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Improved
                        </p>
                        <p className="mt-2 text-sm leading-7 text-white">
                          {item.improved_text}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Why this is better
                      </p>
                      <p className="mt-2 text-sm leading-7 text-slate-300">
                        {item.reason}
                      </p>
                    </div>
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