export interface ReflectionQuestion {
  id: string;
  number: string;
  title: string;
  prompt: string;
  placeholder: string;
  quickIdeas: string[];
  competencyTag: string;
}

export interface EvaluationLevel {
  level: string;
  descriptor: string;
}

export const UNIT_METADATA = {
  discipline: "Informatică și TIC",
  grade: "Clasa a VII-a",
  unit: "Unitatea 2: Editorul multimedia",
  curriculumRef: "Programa școlară OMEN nr. 3393/2017",
  standardsRef: "Standarde Naționale de Evaluare (2026)",
};

export const CLASS_OPTIONS = [
  "Clasa a VII-a A",
  "Clasa a VII-a B",
  "Clasa a VII-a C",
  "Clasa a VII-a D",
  "Clasa a VII-a E",
];

export const CURRICULUM_COMPETENCIES = [
  {
    code: "CS 1.2",
    text: "Editarea și combinarea fișierelor audio, imagine și video într-o succesiune logică pe axa timpului (timeline).",
  },
  {
    code: "CS 2.1",
    text: "Aplicarea operațiilor specifice într-un editor multimedia: decupare, ajustare volum, tranziții, titluri și export în format standard (.mp4).",
  },
  {
    code: "CS 3.1",
    text: "Respectarea drepturilor de autor, a licențelor deschise (Creative Commons) și a eticii digitale prin citarea surselor utilizate.",
  },
];

export const EVALUATION_LEVELS: EvaluationLevel[] = [
  {
    level: "Nivel Inițial (Suficient)",
    descriptor: "Importă materiale media și realizează o înșiruire simplă de cadre, cu export de bază.",
  },
  {
    level: "Nivel Mediu (Bine)",
    descriptor: "Taie și ordonează secvențele pe axa timpului, adaugă titlu și fundal audio la un nivel echilibrat.",
  },
  {
    level: "Nivel Avansat (Foarte Bine)",
    descriptor: "Sincronizează precis pistele audio-video, folosește tranziții motivate estetic și citează corect sursele.",
  },
];

export const CES_MOOD_OPTIONS = [
  "Mândru și încrezător",
  "Curios, mai am de exersat",
  "Am nevoie de un pas mai simplu",
];

export const CES_CHECKLIST_ITEMS = [
  "Am importat imaginile, clipurile sau sunetele în editor",
  "Am tăiat părțile nedorite și am aranjat ordinea pe axa timpului",
  "Am adăugat muzică de fundal sau înregistrare vocală",
  "Am introdus cel puțin un titlu lizibil și o tranziție potrivită",
  "Am verificat dacă am voie să folosesc materialele (drepturi de autor)",
  "Am exportat proiectul final ca fișier video (.mp4)",
];

export const REFLECTION_QUESTIONS: ReflectionQuestion[] = [
  {
    id: "q1",
    number: "01",
    title: "Scopul, tema și mesajul proiectului multimedia",
    prompt: "Despre ce este materialul tău multimedia, ce mesaj ai vrut să transmiți și cui se adresează?",
    placeholder: "Exemplu: Am realizat un scurt videoclip de 90 de secunde despre protejarea pădurilor, adresat colegilor de clasă, folosind 6 fotografii, narațiune vocală și muzică ambientală...",
    quickIdeas: [
      "Am creat un mini-documentar despre...",
      "Mesajul principal al clipului este...",
      "Publicul țintă al proiectului sunt colegii mei și...",
    ],
    competencyTag: "Planificare · CS 1.2",
  },
  {
    id: "q2",
    number: "02",
    title: "Operații și instrumente folosite pe axa timpului (Timeline)",
    prompt: "Ce editor multimedia ai folosit și ce operații tehnice concrete ai aplicat pe pistele video și audio?",
    placeholder: "Exemplu: Am lucrat în Shotcut / CapCut / OpenShot. Am decupat secvențele lungi (Split), am plasat muzica pe o pistă audio separată și am adăugat fade-in/fade-out la început și sfârșit...",
    quickIdeas: [
      "Am folosit editorul multimedia pentru a tăia și alipi...",
      "Pe pista audio am reglat volumul ca să se audă clar...",
      "Am adăugat titluri de început și generic de final...",
    ],
    competencyTag: "Tehnică · CS 2.1",
  },
  {
    id: "q3",
    number: "03",
    title: "Dificultăți întâmpinate și soluții găsite",
    prompt: "Ce problemă tehnică sau de montaj te-a încurcat cel mai mult și cum ai reușit să o rezolvi?",
    placeholder: "Exemplu: Muzica de fundal acoperea vocea mea. Am redus volumul pistei muzicale la -18 dB și am folosit efectul de atenuare treptată (Fade Out)...",
    quickIdeas: [
      "Cel mai greu a fost să sincronizez imaginea cu sunetul, dar am rezolvat prin...",
      "Un fișier nu se încărca în formatul inițial, așa că l-am convertit în...",
      "Textul nu se vedea bine pe fundal, așa că am schimbat...",
    ],
    competencyTag: "Depanare · CS 2.1",
  },
  {
    id: "q4",
    number: "04",
    title: "Estetică, ritm și sincronizare audio-video",
    prompt: "Cum ai ales ritmul cadrelor, tranzițiile și fontul titlurilor astfel încât rezultatul să fie plăcut și clar?",
    placeholder: "Exemplu: Am evitat tranzițiile prea aglomerate și am păstrat doar dizolvarea lină (Cross Dissolve) între scene, iar textul l-am scris alb cu contur închis pentru contrast bun...",
    quickIdeas: [
      "Am ales tranziții simple (Cross Dissolve) pentru a nu obosi privitorul...",
      "Am sincronizat schimbarea imaginilor cu ritmul muzicii...",
      "Am verificat contrastul dintre text și fundal ca să fie ușor de citit...",
    ],
    competencyTag: "Calitate · CS 1.2",
  },
  {
    id: "q5",
    number: "05",
    title: "Etică digitală, drepturi de autor și export final",
    prompt: "De unde ai luat imaginile sau sunetele, cum ai verificat licențele (drepturile de autor) și în ce format ai exportat proiectul?",
    placeholder: "Exemplu: Am descărcat imagini cu licență Creative Commons de pe Wikimedia/Pixabay, am trecut autorii în genericul de final și am exportat clipul în format .mp4 (1080p)...",
    quickIdeas: [
      "Am folosit doar materiale proprii sau resurse libere Creative Commons...",
      "Am menționat sursele în genericul de final al clipului...",
      "Am exportat proiectul în format .mp4 pentru compatibilitate bună...",
    ],
    competencyTag: "Etică & Export · CS 3.1",
  },
  {
    id: "q6",
    number: "06",
    title: "Autoevaluare și plan de perfecționare (Standarde 2026)",
    prompt: "La ce nivel din Standardele de Evaluare te încadrezi acum și ce ai îmbunătăți dacă ai continua acest proiect?",
    placeholder: "Exemplu: Consider că mă situez la nivelul Mediu/Avansat deoarece am sincronizat sunetul și am citat sursele. Data viitoare aș adăuga subtitrări și o voce mai clară...",
    quickIdeas: [
      "Cred că am atins nivelul Mediu / Avansat deoarece...",
      "Cel mai mândru sunt de...",
      "La următorul proiect multimedia vreau să învăț să...",
    ],
    competencyTag: "Autoevaluare · 2026",
  },
];
