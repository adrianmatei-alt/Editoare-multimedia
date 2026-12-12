import { useEffect, useMemo, useRef, useState } from "react";
import {
  Accessibility,
  BookOpen,
  CheckSquare,
  Download,
  FileCheck2,
  RotateCcw,
  Square,
  Volume2,
  AlertTriangle,
} from "lucide-react";
import {
  CES_CHECKLIST_ITEMS,
  CES_MOOD_OPTIONS,
  CLASS_OPTIONS,
  CURRICULUM_COMPETENCIES,
  EVALUATION_LEVELS,
  REFLECTION_QUESTIONS,
  UNIT_METADATA,
} from "./data/multimediaUnit";
import { QuestionCard } from "./components/QuestionCard";
import { SocraticMentorPanel, type MentorMessage } from "./components/SocraticMentorPanel";
import { exportWorksheetToPdf } from "./utils/pdfExport";

const STORAGE_KEY = "multimedia_reflection_v7_u2";

interface PersistedState {
  studentName: string;
  studentClass: string;
  projectTitle: string;
  date: string;
  cesMode: boolean;
  mood: string;
  checkedSteps: string[];
  selectedEvalLevel: string;
  answers: Record<string, string>;
  mentorMessages: MentorMessage[];
}

function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createInitialState(): PersistedState {
  return {
    studentName: "",
    studentClass: CLASS_OPTIONS[0],
    projectTitle: "",
    date: getTodayIso(),
    cesMode: false,
    mood: "",
    checkedSteps: [],
    selectedEvalLevel: "",
    answers: {},
    mentorMessages: [],
  };
}

function loadSavedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...createInitialState(),
      ...parsed,
      answers: parsed.answers ?? {},
      checkedSteps: Array.isArray(parsed.checkedSteps) ? parsed.checkedSteps : [],
      mentorMessages: Array.isArray(parsed.mentorMessages) ? parsed.mentorMessages : [],
    };
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadSavedState());
  const [nameError, setNameError] = useState(false);
  const [mentorLoading, setMentorLoading] = useState(false);
  const [mentorError, setMentorError] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const sheetRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.body.classList.toggle("ces-mode", state.cesMode);
    return () => {
      document.body.classList.remove("ces-mode");
    };
  }, [state.cesMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const completedCount = useMemo(() => {
    return REFLECTION_QUESTIONS.filter(
      (q) => (state.answers[q.id] ?? "").trim().length >= 10
    ).length;
  }, [state.answers]);

  const progressPercent = Math.round(
    (completedCount / REFLECTION_QUESTIONS.length) * 100
  );

  const handleSpeak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ro-RO";
    utterance.rate = state.cesMode ? 0.9 : 1;
    window.speechSynthesis.speak(utterance);
  };

  const toggleChecklistStep = (step: string) => {
    setState((prev) => {
      const exists = prev.checkedSteps.includes(step);
      return {
        ...prev,
        checkedSteps: exists
          ? prev.checkedSteps.filter((s) => s !== step)
          : [...prev.checkedSteps, step],
      };
    });
  };

  const buildPayloadAnswers = () =>
    REFLECTION_QUESTIONS.map((q) => ({
      id: q.id,
      title: `${q.number}. ${q.title}`,
      answer: state.answers[q.id] ?? "",
    }));

  const handleRequestInitialFeedback = async () => {
    setMentorError(null);
    setMentorLoading(true);
    try {
      const response = await fetch("/api/socratic-mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: state.studentName,
          studentClass: state.studentClass,
          projectTitle: state.projectTitle,
          cesMode: state.cesMode,
          mood: state.mood,
          checkedSteps: state.checkedSteps,
          answers: buildPayloadAnswers(),
          history: [],
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || "Nu s-a putut obține răspunsul mentorului.");
      }

      setState((prev) => ({
        ...prev,
        mentorMessages: [{ role: "model", text: data.reply! }],
      }));
    } catch (err) {
      setMentorError(
        err instanceof Error
          ? err.message
          : "Eroare de conexiune cu Mentorul Socratic AI."
      );
    } finally {
      setMentorLoading(false);
    }
  };

  const handleSendFollowUp = async (followUpText: string) => {
    setMentorError(null);
    const updatedHistory: MentorMessage[] = [
      ...state.mentorMessages,
      { role: "user", text: followUpText },
    ];

    setState((prev) => ({
      ...prev,
      mentorMessages: updatedHistory,
    }));

    setMentorLoading(true);
    try {
      const response = await fetch("/api/socratic-mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: state.studentName,
          studentClass: state.studentClass,
          projectTitle: state.projectTitle,
          cesMode: state.cesMode,
          mood: state.mood,
          checkedSteps: state.checkedSteps,
          answers: buildPayloadAnswers(),
          history: state.mentorMessages,
          followUpMessage: followUpText,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || "Nu s-a putut obține răspunsul mentorului.");
      }

      setState((prev) => ({
        ...prev,
        mentorMessages: [...updatedHistory, { role: "model", text: data.reply! }],
      }));
    } catch (err) {
      setMentorError(
        err instanceof Error
          ? err.message
          : "Eroare de conexiune cu Mentorul Socratic AI."
      );
    } finally {
      setMentorLoading(false);
    }
  };

  const handleExportPdf = async () => {
    setPdfNotice(null);
    if (!state.studentName.trim()) {
      setNameError(true);
      nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      nameInputRef.current?.focus();
      setPdfNotice({
        type: "error",
        text: "Completează Numele și Prenumele elevului înainte de exportul PDF.",
      });
      return;
    }

    if (!sheetRef.current) return;

    setExportingPdf(true);
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 90);
      });
    });

    try {
      await exportWorksheetToPdf(sheetRef.current, state.studentName);
      setPdfNotice({
        type: "success",
        text: "Fișa A4 a fost generată și descărcată în format PDF.",
      });
    } catch (err) {
      console.error("PDF export failed:", err);
      setPdfNotice({
        type: "error",
        text: "Exportul PDF a întâmpinat o problemă tehnică. Încearcă din nou.",
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleConfirmReset = () => {
    const fresh = createInitialState();
    setState(fresh);
    setNameError(false);
    setMentorError(null);
    setPdfNotice(null);
    setConfirmReset(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact sticky progress header (well within 15% mobile height budget) */}
      <header
        className="sticky top-0 z-30 border-b px-4 py-2.5"
        style={{
          backgroundColor: state.cesMode ? "#fdfbf7" : "rgba(255, 255, 255, 0.96)",
          borderColor: state.cesMode ? "#1d4ed8" : "#e2e8f0",
          backdropFilter: "blur(8px)",
        }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[210px]">
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold mb-1">
              <span style={{ color: "#0f172a" }}>Progres Auto-Reflecție</span>
              <span className="tabular-nums" style={{ color: "#3730a3" }}>
                {completedCount}/{REFLECTION_QUESTIONS.length} completate · {progressPercent}%
              </span>
            </div>
            <div
              className="h-2.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: "#e2e8f0" }}
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPercent}%`,
                  backgroundColor: progressPercent === 100 ? "#059669" : "#4338ca",
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setState((prev) => ({ ...prev, cesMode: !prev.cesMode }))
            }
            className="btn-ces-toggle inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            aria-pressed={state.cesMode}
          >
            <Accessibility className="w-4 h-4" />
            Mod Sprijin CES: {state.cesMode ? "ACTIV" : "OPRIT"}
          </button>
        </div>
      </header>

      <div className="max-w-5xl w-full mx-auto px-4 pt-6 pb-12 flex-1">
        {/* Printable A4 Worksheet Container */}
        <main
          id="printable-sheet"
          ref={sheetRef}
          className={`worksheet-surface rounded-2xl p-5 sm:p-8 shadow-sm ${
            exportingPdf ? "exporting-pdf" : ""
          }`}
        >
          {/* Editorial Header */}
          <div
            className="pb-5 mb-6 border-b"
            style={{ borderColor: "#e2e8f0" }}
          >
            <div
              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-medium mb-2"
              style={{ color: "#4338ca" }}
            >
              <span>{UNIT_METADATA.discipline}</span>
              <span aria-hidden="true">·</span>
              <span>{UNIT_METADATA.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{UNIT_METADATA.unit}</span>
              {state.cesMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span style={{ color: "#1d4ed8", fontWeight: 700 }}>
                    Mod Sprijin CES Activ
                  </span>
                </>
              )}
            </div>

            <h1
              className="text-2xl sm:text-3xl font-bold m-0 mb-1.5"
              style={{ color: "#1e1b4b" }}
            >
              Fișă de Auto-Reflecție & Mentorat Socratic
            </h1>
            <p className="text-sm m-0" style={{ color: "#475569" }}>
              {UNIT_METADATA.curriculumRef} · {UNIT_METADATA.standardsRef}
            </p>
          </div>

          {/* Student Identification Grid */}
          <section
            aria-label="Date de identificare elev"
            className="rounded-xl p-4 sm:p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            style={{
              backgroundColor: "#eef2ff",
              border: "1px solid #c7d2fe",
            }}
          >
            <div>
              <label
                htmlFor="studentName"
                className="block text-xs font-bold mb-1.5"
                style={{ color: "#1e1b4b" }}
              >
                Nume și Prenume Elev *
              </label>
              {exportingPdf ? (
                <div className="pdf-text-mirror">{state.studentName || "—"}</div>
              ) : (
                <>
                  <input
                    ref={nameInputRef}
                    id="studentName"
                    type="text"
                    value={state.studentName}
                    onChange={(e) => {
                      setNameError(false);
                      setPdfNotice(null);
                      setState((prev) => ({ ...prev, studentName: e.target.value }));
                    }}
                    placeholder="Ex: Popescu Andrei"
                    className={`worksheet-input w-full rounded-lg px-3 py-2 text-sm ${
                      nameError ? "has-error" : ""
                    }`}
                  />
                  {nameError && (
                    <p
                      className="text-xs font-semibold mt-1 mb-0 flex items-center gap-1"
                      style={{ color: "#dc2626" }}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Te rog să completezi Numele și Prenumele.
                    </p>
                  )}
                </>
              )}
            </div>

            <div>
              <label
                htmlFor="studentClass"
                className="block text-xs font-bold mb-1.5"
                style={{ color: "#1e1b4b" }}
              >
                Clasa
              </label>
              {exportingPdf ? (
                <div className="pdf-text-mirror">{state.studentClass}</div>
              ) : (
                <select
                  id="studentClass"
                  value={state.studentClass}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, studentClass: e.target.value }))
                  }
                  className="worksheet-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="projectTitle"
                className="block text-xs font-bold mb-1.5"
                style={{ color: "#1e1b4b" }}
              >
                Tema proiectului multimedia
              </label>
              {exportingPdf ? (
                <div className="pdf-text-mirror">
                  {state.projectTitle.trim() || "Nespecificată"}
                </div>
              ) : (
                <input
                  id="projectTitle"
                  type="text"
                  value={state.projectTitle}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, projectTitle: e.target.value }))
                  }
                  placeholder="Ex: Protejarea naturii"
                  className="worksheet-input w-full rounded-lg px-3 py-2 text-sm"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="reflectionDate"
                className="block text-xs font-bold mb-1.5"
                style={{ color: "#1e1b4b" }}
              >
                Data completării
              </label>
              {exportingPdf ? (
                <div className="pdf-text-mirror tabular-nums">{state.date}</div>
              ) : (
                <input
                  id="reflectionDate"
                  type="date"
                  value={state.date}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="worksheet-input tabular-nums w-full rounded-lg px-3 py-2 text-sm"
                />
              )}
            </div>
          </section>

          {/* Curriculum Competencies & Evaluation Standards 2026 */}
          <section
            aria-label="Competențe și Standarde de Evaluare"
            className="worksheet-subtle rounded-xl p-4 sm:p-5 mb-6"
          >
            <h2
              className="text-base font-bold m-0 mb-3 flex items-center gap-2"
              style={{ color: "#1e1b4b" }}
            >
              <BookOpen className="w-4 h-4" style={{ color: "#0e7490" }} />
              Competențe specifice urmărite · Unitatea 2: Editorul multimedia
            </h2>

            <ul className="m-0 pl-5 space-y-1.5 text-sm" style={{ color: "#334155" }}>
              {CURRICULUM_COMPETENCIES.map((comp) => (
                <li key={comp.code}>
                  <strong style={{ color: "#0f172a" }}>{comp.code}:</strong> {comp.text}
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-4 border-t" style={{ borderColor: "#cbd5e1" }}>
              <div
                className="text-xs font-bold mb-2.5"
                style={{ color: "#0f172a" }}
              >
                Autoevaluare rapidă după Standardele Naționale de Evaluare (2026) — alege nivelul pe care consideri că l-ai atins:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {EVALUATION_LEVELS.map((item) => {
                  const selected = state.selectedEvalLevel === item.level;
                  return (
                    <button
                      key={item.level}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          selectedEvalLevel: selected ? "" : item.level,
                        }))
                      }
                      className="text-left rounded-lg p-3 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: selected ? "#eef2ff" : "#ffffff",
                        border: selected
                          ? "1.5px solid #4338ca"
                          : "1px solid #cbd5e1",
                        color: "#0f172a",
                      }}
                    >
                      <div
                        className="text-xs font-bold mb-1"
                        style={{ color: selected ? "#312e81" : "#0e7490" }}
                      >
                        {selected ? "✓ " : ""}
                        {item.level}
                      </div>
                      <div className="text-xs leading-relaxed" style={{ color: "#475569" }}>
                        {item.descriptor}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Special CES Support Panel (Visible when CES mode is active) */}
          {state.cesMode && (
            <section
              aria-label="Panou de sprijin CES"
              className="rounded-xl p-5 mb-6"
              style={{
                backgroundColor: "#eff6ff",
                border: "1.5px solid #1d4ed8",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2
                  className="text-base sm:text-lg font-bold m-0"
                  style={{ color: "#1e3a8a" }}
                >
                  Panou de Sprijin CES — Pas cu Pas
                </h2>
                {!exportingPdf && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeak(
                        "Bun venit în modul de sprijin. Alege cum te simți după proiect și bifează pașii pe care i-ai făcut deja în editorul multimedia."
                      )
                    }
                    className="no-export inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "#ffffff",
                      border: "1.5px solid #1d4ed8",
                      color: "#1e40af",
                    }}
                  >
                    <Volume2 className="w-4 h-4" />
                    Ascultă instrucțiunile
                  </button>
                )}
              </div>

              <div className="mb-4">
                <div
                  className="text-sm font-semibold mb-2"
                  style={{ color: "#1e3a8a" }}
                >
                  1. Cum te simți după ce ai lucrat la proiectul multimedia?
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {CES_MOOD_OPTIONS.map((moodOption) => {
                    const isSelected = state.mood === moodOption;
                    return (
                      <button
                        key={moodOption}
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, mood: moodOption }))
                        }
                        className="px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isSelected ? "#dbeafe" : "#ffffff",
                          border: isSelected
                            ? "2px solid #1d4ed8"
                            : "1.5px solid #94a3b8",
                          color: isSelected ? "#1e3a8a" : "#1f2937",
                        }}
                      >
                        {isSelected ? "✓ " : ""}
                        {moodOption}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div
                  className="text-sm font-semibold mb-2"
                  style={{ color: "#1e3a8a" }}
                >
                  2. Bifează pașii pe care i-ai realizat în editorul multimedia:
                </div>
                <ul className="list-none p-0 m-0 space-y-2">
                  {CES_CHECKLIST_ITEMS.map((step) => {
                    const checked = state.checkedSteps.includes(step);
                    return (
                      <li key={step}>
                        <button
                          type="button"
                          onClick={() => toggleChecklistStep(step)}
                          className="w-full text-left flex items-center gap-3 px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors"
                          style={{
                            backgroundColor: checked ? "#ecfdf5" : "#ffffff",
                            border: checked
                              ? "1.5px solid #059669"
                              : "1px solid #cbd5e1",
                            color: "#0f172a",
                          }}
                          aria-pressed={checked}
                        >
                          {checked ? (
                            <CheckSquare
                              className="w-5 h-5 shrink-0"
                              style={{ color: "#059669" }}
                            />
                          ) : (
                            <Square
                              className="w-5 h-5 shrink-0"
                              style={{ color: "#64748b" }}
                            />
                          )}
                          <span className="text-sm sm:text-base">{step}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          )}

          {/* 6 Structured Self-Reflection Questions */}
          <section aria-label="Întrebări de auto-reflecție">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2
                className="text-lg sm:text-xl font-bold m-0"
                style={{ color: "#0f172a" }}
              >
                Întrebări de Auto-Reflecție
              </h2>
              <span className="text-xs font-medium" style={{ color: "#64748b" }}>
                Răspunde clar, cu exemple din proiectul tău
              </span>
            </div>

            {REFLECTION_QUESTIONS.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                value={state.answers[q.id] ?? ""}
                cesMode={state.cesMode}
                exportingPdf={exportingPdf}
                onChange={(val) =>
                  setState((prev) => ({
                    ...prev,
                    answers: { ...prev.answers, [q.id]: val },
                  }))
                }
                onSpeak={handleSpeak}
              />
            ))}
          </section>

          {/* Socratic AI Mentor Section */}
          <SocraticMentorPanel
            messages={state.mentorMessages}
            isLoading={mentorLoading}
            error={mentorError}
            cesMode={state.cesMode}
            exportingPdf={exportingPdf}
            completedCount={completedCount}
            onRequestInitialFeedback={handleRequestInitialFeedback}
            onSendFollowUp={handleSendFollowUp}
            onSpeak={handleSpeak}
          />

          {/* Footer / Teacher Observation Area */}
          <footer
            className="mt-6 pt-4 border-t border-dashed text-xs flex flex-wrap justify-between gap-4"
            style={{ borderColor: "#cbd5e1", color: "#64748b" }}
          >
            <div>
              Portofoliu digital · Informatică și TIC · Clasa a VII-a · Unitatea 2: Editorul multimedia
            </div>
            <div>
              Observații profesor / Verificare portofoliu: ___________________________
            </div>
          </footer>
        </main>

        {/* Bottom Actions Bar */}
        <div
          className="mt-5 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: state.cesMode ? "#fdfbf7" : "#ffffff",
            border: "1px solid #cbd5e1",
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium" style={{ color: "#64748b" }}>
              Progresul tău este salvat automat local în browser.
            </span>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-secondary-action inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Resetează fișa
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                  }}
                >
                  Confirmă resetarea
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-secondary-action px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Anulează
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 ml-auto">
            {pdfNotice && (
              <span
                className="text-xs font-semibold inline-flex items-center gap-1.5"
                style={{
                  color: pdfNotice.type === "success" ? "#047857" : "#dc2626",
                }}
              >
                {pdfNotice.type === "success" ? (
                  <FileCheck2 className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                {pdfNotice.text}
              </span>
            )}

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "#047857",
                color: "#ffffff",
                border: "none",
                opacity: exportingPdf ? 0.7 : 1,
              }}
            >
              <Download className="w-4 h-4" />
              {exportingPdf ? "Se generează PDF A4..." : "Exportă Fișa PDF (A4)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
