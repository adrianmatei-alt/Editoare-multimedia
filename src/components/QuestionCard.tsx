import { CheckCircle2, Clock, Volume2, Sparkles } from "lucide-react";
import type { ReflectionQuestion } from "../data/multimediaUnit";

interface QuestionCardProps {
  question: ReflectionQuestion;
  value: string;
  cesMode: boolean;
  exportingPdf: boolean;
  onChange: (value: string) => void;
  onSpeak: (text: string) => void;
}

export function QuestionCard({
  question,
  value,
  cesMode,
  exportingPdf,
  onChange,
  onSpeak,
}: QuestionCardProps) {
  const trimmedLength = value.trim().length;
  const isCompleted = trimmedLength >= 10;

  const handleAppendIdea = (idea: string) => {
    const current = value.trim();
    if (!current) {
      onChange(idea + " ");
    } else if (!current.includes(idea)) {
      onChange(`${value.trimEnd()}\n${idea} `);
    }
  };

  return (
    <article
      className="rounded-xl p-4 sm:p-5 mb-4"
      style={{
        backgroundColor: cesMode && !exportingPdf ? "#fdfbf7" : "#ffffff",
        border: isCompleted
          ? "1.5px solid #10b981"
          : "1px solid #cbd5e1",
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
        <div className="flex-1 min-w-[220px]">
          <div
            className="text-xs font-medium mb-1"
            style={{ color: "#64748b" }}
          >
            {question.number} · {question.competencyTag}
          </div>
          <h3
            className="text-base sm:text-lg font-bold m-0"
            style={{ color: "#0f172a" }}
          >
            {question.title}
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {cesMode && !exportingPdf && (
            <button
              type="button"
              onClick={() => onSpeak(`${question.title}. ${question.prompt}`)}
              className="no-export inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
              style={{
                border: "1.5px solid #1d4ed8",
                backgroundColor: "#ffffff",
                color: "#1e40af",
              }}
              aria-label={`Citește cu voce tare întrebarea ${question.number}`}
            >
              <Volume2 className="w-4 h-4" />
              Citește
            </button>
          )}

          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap"
            style={
              isCompleted
                ? {
                    backgroundColor: "#ecfdf5",
                    color: "#047857",
                    border: "1px solid #a7f3d0",
                  }
                : {
                    backgroundColor: "#fffbeb",
                    color: "#b45309",
                    border: "1px solid #fde68a",
                  }
            }
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Completat
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                De completat
              </>
            )}
          </span>
        </div>
      </div>

      <p
        className="text-sm sm:text-base mb-3 mt-0"
        style={{ color: "#334155" }}
      >
        {question.prompt}
      </p>

      {exportingPdf ? (
        <div className="pdf-text-mirror">
          {value.trim() ? value : "— Răspuns necompletat —"}
        </div>
      ) : (
        <textarea
          id={`question-${question.id}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.placeholder}
          rows={cesMode ? 4 : 3}
          className="worksheet-input w-full rounded-lg p-3 text-sm sm:text-base resize-y"
          aria-label={question.title}
        />
      )}

      {!exportingPdf && (
        <div className="no-export flex flex-wrap items-center justify-between gap-2 mt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 text-xs font-medium mr-1"
              style={{ color: "#64748b" }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Idei de început:
            </span>
            {question.quickIdeas.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => handleAppendIdea(idea)}
                className="text-xs px-2.5 py-1 rounded-md cursor-pointer transition-colors text-left"
                style={{
                  backgroundColor: "#eef2ff",
                  color: "#312e81",
                  border: "1px dashed #6366f1",
                }}
              >
                + {idea}
              </button>
            ))}
          </div>

          <span
            className="tabular-nums text-xs font-medium ml-auto"
            style={{ color: "#64748b" }}
          >
            {value.length} caractere
          </span>
        </div>
      )}
    </article>
  );
}
