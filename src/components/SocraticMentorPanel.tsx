import { useState } from "react";
import { MessageSquareHeart, Send, RefreshCw, Volume2, AlertCircle } from "lucide-react";

export interface MentorMessage {
  role: "user" | "model";
  text: string;
}

interface SocraticMentorPanelProps {
  messages: MentorMessage[];
  isLoading: boolean;
  error: string | null;
  cesMode: boolean;
  exportingPdf: boolean;
  completedCount: number;
  onRequestInitialFeedback: () => void;
  onSendFollowUp: (message: string) => void;
  onSpeak: (text: string) => void;
}

export function SocraticMentorPanel({
  messages,
  isLoading,
  error,
  cesMode,
  exportingPdf,
  completedCount,
  onRequestInitialFeedback,
  onSendFollowUp,
  onSpeak,
}: SocraticMentorPanelProps) {
  const [followUpInput, setFollowUpInput] = useState("");

  const handleSubmitFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = followUpInput.trim();
    if (!trimmed || isLoading) return;
    onSendFollowUp(trimmed);
    setFollowUpInput("");
  };

  const hasStarted = messages.length > 0;
  const lastModelMessage = [...messages].reverse().find((m) => m.role === "model");

  return (
    <section
      className="mt-6 rounded-xl p-5"
      style={{
        backgroundColor: cesMode && !exportingPdf ? "#eff6ff" : "#f8fafc",
        border: "1.5px solid #6366f1",
      }}
      aria-label="Mentor Socratic AI"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h2
            className="text-lg sm:text-xl font-bold m-0 flex items-center gap-2"
            style={{ color: "#312e81" }}
          >
            <MessageSquareHeart className="w-5 h-5" style={{ color: "#4338ca" }} />
            Mentor Socratic AI
          </h2>
          <p className="text-sm mt-1 mb-0" style={{ color: "#334155" }}>
            Primește feedback personalizat și întrebări de ghidare pentru proiectul tău multimedia, fără a-ți lua meritul propriilor idei.
          </p>
        </div>

        {!exportingPdf && (
          <div className="no-export flex items-center gap-2">
            {lastModelMessage && cesMode && (
              <button
                type="button"
                onClick={() => onSpeak(lastModelMessage.text)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  border: "1.5px solid #1d4ed8",
                  backgroundColor: "#ffffff",
                  color: "#1e40af",
                }}
              >
                <Volume2 className="w-4 h-4" />
                Ascultă mentorul
              </button>
            )}

            <button
              type="button"
              onClick={onRequestInitialFeedback}
              disabled={isLoading || completedCount === 0}
              className="btn-primary-action inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              {hasStarted ? "Actualizează analiza" : "Cere feedback socratic"}
            </button>
          </div>
        )}
      </div>

      {!hasStarted && !isLoading && !error && (
        <div
          className="rounded-lg p-4 text-sm"
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #cbd5e1",
            color: "#475569",
          }}
        >
          {completedCount === 0
            ? "Completează cel puțin o întrebare din fișă (minim 10 caractere), apoi apasă „Cere feedback socratic” pentru a începe dialogul cu mentorul."
            : `Ai ${completedCount} ${completedCount === 1 ? "răspuns pregătit" : "răspunsuri pregătite"}. Apasă butonul „Cere feedback socratic” pentru a primi ghidare personalizată.`}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg p-3.5 text-sm flex items-start gap-2.5 mb-3"
          style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {hasStarted && (
        <div className="space-y-3 mt-3">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className="rounded-lg p-3.5 text-sm sm:text-base"
              style={
                msg.role === "model"
                  ? {
                      backgroundColor: "#ffffff",
                      border: "1px solid #c7d2fe",
                      color: "#0f172a",
                    }
                  : {
                      backgroundColor: "#eef2ff",
                      border: "1px solid #a5b4fc",
                      color: "#1e1b4b",
                    }
              }
            >
              <div
                className="text-xs font-bold mb-1"
                style={{
                  color: msg.role === "model" ? "#3730a3" : "#4338ca",
                }}
              >
                {msg.role === "model" ? "Mentor Socratic AI" : "Răspunsul tău"}
              </div>
              <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
            </div>
          ))}
        </div>
      )}

      {isLoading && (
        <div
          className="rounded-lg p-4 text-sm mt-3"
          style={{
            backgroundColor: "#ffffff",
            border: "1px solid #c7d2fe",
            color: "#3730a3",
          }}
        >
          Mentorul Socratic citește reflecțiile tale și pregătește o întrebare de ghidare...
        </div>
      )}

      {hasStarted && !exportingPdf && (
        <form
          onSubmit={handleSubmitFollowUp}
          className="no-export mt-3 flex flex-wrap gap-2"
        >
          <input
            type="text"
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            placeholder="Răspunde aici la întrebarea Mentorului Socratic..."
            disabled={isLoading}
            className="worksheet-input flex-1 min-w-[220px] rounded-lg px-3.5 py-2.5 text-sm sm:text-base"
            aria-label="Răspuns pentru Mentorul Socratic"
          />
          <button
            type="submit"
            disabled={isLoading || !followUpInput.trim()}
            className="btn-primary-action inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            Trimite răspuns
          </button>
        </form>
      )}
    </section>
  );
}
