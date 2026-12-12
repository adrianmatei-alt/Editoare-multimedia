import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

function sanitizeCssColorFunctions(cssText: string): string {
  // html2canvas 1.4.1 cannot parse oklch() / oklab() / color-mix() in stylesheets.
  // Replace them with safe neutral fallbacks in the cloned document stylesheet.
  return cssText
    .replace(/oklch\([^)]*\)/gi, "#334155")
    .replace(/oklab\([^)]*\)/gi, "#334155")
    .replace(/color-mix\([^;{}]*\)/gi, "#e2e8f0");
}

export async function exportWorksheetToPdf(
  element: HTMLElement,
  studentName: string
): Promise<void> {
  const safeName = studentName
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const fileName = `Fisa_AutoReflectie_Multimedia_${safeName || "Elev"}.pdf`;

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    onclone: (clonedDoc) => {
      const styleTags = clonedDoc.querySelectorAll("style");
      styleTags.forEach((tag) => {
        if (tag.textContent) {
          tag.textContent = sanitizeCssColorFunctions(tag.textContent);
        }
      });

      const clonedBody = clonedDoc.body;
      clonedBody.style.backgroundColor = "#ffffff";
      clonedBody.style.color = "#0f172a";
    },
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 10;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm * 2;

  const pxPerMm = canvas.width / printableWidthMm;
  const pageSliceHeightPx = Math.floor(printableHeightMm * pxPerMm);

  let currentY = 0;
  let pageIndex = 0;

  while (currentY < canvas.height) {
    const sliceHeightPx = Math.min(pageSliceHeightPx, canvas.height - currentY);

    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeightPx;

    const ctx = pageCanvas.getContext("2d");
    if (!ctx) {
      throw new Error("Nu s-a putut inițializa contextul grafic pentru PDF.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    ctx.drawImage(
      canvas,
      0,
      currentY,
      canvas.width,
      sliceHeightPx,
      0,
      0,
      canvas.width,
      sliceHeightPx
    );

    const imgData = pageCanvas.toDataURL("image/jpeg", 0.95);
    const renderedHeightMm = sliceHeightPx / pxPerMm;

    if (pageIndex > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      imgData,
      "JPEG",
      marginMm,
      marginMm,
      printableWidthMm,
      renderedHeightMm,
      undefined,
      "FAST"
    );

    currentY += sliceHeightPx;
    pageIndex += 1;
  }

  pdf.save(fileName);
}
