import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface ReflectionItem {
  id: string;
  title: string;
  answer: string;
}

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

interface MentorRequestBody {
  studentName?: string;
  studentClass?: string;
  projectTitle?: string;
  cesMode?: boolean;
  mood?: string;
  checkedSteps?: string[];
  answers?: ReflectionItem[];
  history?: ChatTurn[];
  followUpMessage?: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildSystemInstruction(cesMode: boolean): string {
  const cesGuidance = cesMode
    ? `\n- MOD SPRIJIN CES ACTIV: Folosește propoziții scurte și clare (maxim 12-15 cuvinte pe propoziție), organizează ideile în puncte aerisite, evită termenii tehnici complecși fără o explicație simplă în paranteză și păstrează un ton foarte blând, calm și încurajator.`
    : "";

  return `Ești un Mentor Socratic cald, încurajator și răbdător pentru un elev de clasa a VII-a la disciplina Informatică și TIC (Unitatea 2: Editorul multimedia, conform Programei școlare OMEN nr. 3393/2017 și Standardelor Naționale de Evaluare 2026).

Reguli pedagogice esențiale:
- Răspunde exclusiv în limba română, cu diacritice corecte și un ton prietenos, potrivit vârstei de 13–14 ani.
- Aplică Metoda Socratică: NU rescrie răspunsurile în locul elevului și NU îi da soluții de-a gata.
- Apreciază mai întâi 1–2 detalii concrete din ce a scris elevul în fișa sa (sau în ultimul său mesaj).
- Identifică cu blândețe un aspect care merită aprofundat din editarea multimedia (ex: sincronizarea pistelor audio-video, ritmul tranzițiilor, lizibilitatea titlurilor/subtitrărilor, alegerea formatului de export ex. MP4/H.264 sau verificarea licențelor / citarea surselor).
- Pune 1–2 întrebări socratice scurte și clare care îl provoacă pe elev să descopere singur următorul pas sau o soluție mai bună.
- Păstrează răspunsul concis (aproximativ 100–170 de cuvinte), bine structurat și ușor de citit.${cesGuidance}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/socratic-mentor", async (req, res) => {
    try {
      const body = req.body as MentorRequestBody;
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const history = Array.isArray(body.history) ? body.history : [];
      const followUpMessage = (body.followUpMessage ?? "").trim();
      const cesMode = Boolean(body.cesMode);

      const filledAnswers = answers.filter((a) => a.answer && a.answer.trim().length > 0);

      if (filledAnswers.length === 0 && !followUpMessage) {
        return res.status(400).json({
          error: "Completează cel puțin un răspuns în fișa de reflecție înainte de a cere feedback de la Mentorul Socratic.",
        });
      }

      const ai = getGeminiClient();

      const studentContext = [
        `Elev: ${body.studentName?.trim() || "Elev clasa a VII-a"}`,
        body.studentClass ? `Clasa: ${body.studentClass}` : "",
        body.projectTitle ? `Tema proiectului multimedia: ${body.projectTitle}` : "",
        cesMode && body.mood ? `Stare declarată (Mod CES): ${body.mood}` : "",
        cesMode && Array.isArray(body.checkedSteps) && body.checkedSteps.length > 0
          ? `Pași bifați de elev: ${body.checkedSteps.join(", ")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const formattedReflection = filledAnswers
        .map((item, idx) => `${idx + 1}. ${item.title}\nRăspuns elev: ${item.answer.trim()}`)
        .join("\n\n");

      const initialPrompt = `Iată fișa mea de auto-reflecție pentru Unitatea 2: Editorul multimedia:\n\n${studentContext}\n\n${formattedReflection}\n\nTe rog să îmi oferi un feedback socratic încurajator și 1–2 întrebări care să mă ajute să îmi îmbunătățesc proiectul sau modul de lucru.`;

      const chatHistory =
        history.length > 0
          ? history.map((turn) => ({
              role: turn.role,
              parts: [{ text: turn.text }],
            }))
          : [];

      const chat = ai.chats.create({
        model: "gemini-4-hydrogen",
        history: chatHistory,
        config: {
          systemInstruction: buildSystemInstruction(cesMode),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const messageToSend = followUpMessage
        ? `Răspunsul meu la întrebarea ta anterioară (având în vedere contextul fișei mele):\n\n${followUpMessage}`
        : initialPrompt;

      const response = await chat.sendMessage({ message: messageToSend });
      const replyText = response.text?.trim();

      if (!replyText) {
        return res.status(502).json({
          error: "Mentorul AI nu a putut genera un răspuns în acest moment. Încearcă din nou.",
        });
      }

      return res.json({ reply: replyText });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      if (errMsg === "MISSING_API_KEY") {
        return res.status(503).json({
          error: "Cheia GEMINI_API_KEY nu este configurată pe server. Verifică panoul Settings > Secrets din AI Studio.",
        });
      }
      if (errMsg.includes("403") || errMsg.includes("API_KEY_INVALID") || errMsg.includes("PERMISSION_DENIED")) {
        return res.status(401).json({
          error: "Cheia API Gemini este invalidă sau nu are permisiunile necesare. Verifică Settings > Secrets.",
        });
      }
      if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED")) {
        return res.status(429).json({
          error: "Limita de solicitări pentru modelul AI a fost atinsă temporar. Încearcă peste câteva momente.",
        });
      }
      console.error("Socratic mentor error:", error);
      return res.status(500).json({
        error: "A apărut o eroare de comunicare cu Mentorul Socratic AI. Te rog să reîncerci.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
