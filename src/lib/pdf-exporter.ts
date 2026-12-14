import { jsPDF } from "jspdf";
import type { GeneratedScore } from "./psychometric-calculus";
import {
  computeMeasureRests,
  getKeySignatureLayout,
  noteToStaffOffset,
  type EngravingTier,
} from "./notation-engraving";

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "mpn-score"
  );
}

function drawScoreMovementOnPdf(
  doc: jsPDF,
  score: GeneratedScore,
  headerTitle: string,
  subtitle: string,
  format: "conductor" | "performer",
  engravingTier: EngravingTier,
  startOnNewPage: boolean
): void {
  if (startOnNewPage) {
    doc.addPage();
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;

  const drawPageHeader = (pageNum: number) => {
    doc.setFont("times", "bold");
    doc.setFontSize(14);
    doc.setTextColor(28, 25, 23);
    doc.text(headerTitle, marginX, 34);

    doc.setFont("times", "italic");
    doc.setFontSize(9.5);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `${subtitle}  ·  ${score.keyRoot} ${score.mode}  ·  ${score.timeSignature}  ·  ♩=${score.tempo}  ·  ${score.dynamicMarking}`,
      marginX,
      48
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `${format === "conductor" ? "Conductor Full Score" : "Performer Parts"} · ${engravingTier.toUpperCase()} · p.${pageNum}`,
      pageWidth - marginX,
      34,
      { align: "right" }
    );

    doc.setDrawColor(190, 175, 140);
    doc.setLineWidth(0.6);
    doc.line(marginX, 56, pageWidth - marginX, 56);
  };

  let pageCounter = 1;
  drawPageHeader(pageCounter);

  const staves = score.staves;
  const barsPerSystem = 4;
  const lineGap = 5.2;
  const staffHeight = lineGap * 4;
  const staveRowGap = format === "conductor" ? 56 : 50;
  const labelWidth = 88;
  const musicStartX = marginX + labelWidth;
  const musicWidth = contentWidth - labelWidth;
  let cursorY = 78;

  for (let startBar = 0; startBar < score.barCount; startBar += barsPerSystem) {
    const endBar = Math.min(score.barCount, startBar + barsPerSystem);
    const barsInSys = endBar - startBar;
    const systemHeight = staves.length * staveRowGap + 26;

    if (cursorY + systemHeight > pageHeight - 36) {
      doc.addPage();
      pageCounter += 1;
      drawPageHeader(pageCounter);
      cursorY = 78;
    }

    const barWidth = musicWidth / barsInSys;

    // System bar numbers & chord symbols
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 100, 60);
    for (let b = 0; b < barsInSys; b++) {
      const mIdx = startBar + b;
      const bx = musicStartX + b * barWidth;
      const chord = score.progression[mIdx]?.symbol ?? "";
      doc.text(`m.${mIdx + 1}  ${chord}`, bx + 4, cursorY - 6);
    }

    // Left vertical system bracket
    doc.setDrawColor(40, 36, 32);
    doc.setLineWidth(1.2);
    doc.line(
      musicStartX,
      cursorY,
      musicStartX,
      cursorY + (staves.length - 1) * staveRowGap + staffHeight
    );

    staves.forEach((stave, sIdx) => {
      const sy = cursorY + sIdx * staveRowGap;
      const clef = stave.instrument.clef;

      // Stave label
      doc.setFont("times", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(28, 25, 23);
      doc.text(stave.actorName.slice(0, 16), marginX, sy + 9);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(100, 95, 88);
      doc.text(stave.instrument.name.slice(0, 18), marginX, sy + 18);

      // 5 staff lines
      doc.setDrawColor(110, 104, 96);
      doc.setLineWidth(0.45);
      for (let ln = 0; ln < 5; ln++) {
        const ly = sy + ln * lineGap;
        doc.line(musicStartX, ly, musicStartX + musicWidth, ly);
      }

      // Key signature accidentals at system start
      const keySig = getKeySignatureLayout(score.keyRoot, score.mode, clef);
      doc.setFont("times", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(40, 36, 32);
      keySig.offsets.forEach((off, kIdx) => {
        const ky = sy + staffHeight - off * (lineGap / 2) + 2;
        doc.text(keySig.type ?? "", musicStartX + 4 + kIdx * 4.5, ky);
      });

      const keyOffsetPad = keySig.count * 4.8 + 8;

      for (let b = 0; b < barsInSys; b++) {
        const mIdx = startBar + b;
        const bx = musicStartX + b * barWidth;
        const measure = stave.measures[mIdx];

        // Barline
        doc.setDrawColor(60, 56, 52);
        doc.setLineWidth(mIdx === score.barCount - 1 ? 1.4 : 0.6);
        doc.line(bx + barWidth, sy, bx + barWidth, sy + staffHeight);

        if (!measure) continue;

        const innerStart = bx + (b === 0 ? keyOffsetPad : 6);
        const innerW = Math.max(12, barWidth - (b === 0 ? keyOffsetPad + 6 : 12));

        // Notes
        for (const note of measure.notes) {
          const offset = noteToStaffOffset(note, clef, stave.instrument.id);
          const nx =
            innerStart +
            (note.startBeat / Math.max(1, score.beatsPerMeasure)) * innerW;
          const ny = sy + staffHeight - offset * (lineGap / 2);

          // Ledger lines if outside 0..8
          doc.setDrawColor(90, 84, 78);
          doc.setLineWidth(0.4);
          if (offset < 0) {
            for (let l = -2; l >= offset; l -= 2) {
              const ly = sy + staffHeight - l * (lineGap / 2);
              doc.line(nx - 4.2, ly, nx + 4.2, ly);
            }
          } else if (offset > 8) {
            for (let l = 10; l <= offset; l += 2) {
              const ly = sy + staffHeight - l * (lineGap / 2);
              doc.line(nx - 4.2, ly, nx + 4.2, ly);
            }
          }

          // Notehead
          doc.setFillColor(28, 25, 23);
          doc.setDrawColor(28, 25, 23);
          if (note.durationBeats >= 2) {
            doc.ellipse(nx, ny, 2.8, 2.0, "S");
          } else {
            doc.ellipse(nx, ny, 2.8, 2.0, "F");
          }

          // Stem
          if (note.durationBeats < 4) {
            const stemUp = offset < 4;
            doc.setLineWidth(0.55);
            if (stemUp) {
              doc.line(nx + 2.6, ny, nx + 2.6, ny - 14);
            } else {
              doc.line(nx - 2.6, ny, nx - 2.6, ny + 14);
            }
          }
        }

        // Rest indicator for empty bar
        if (measure.notes.length === 0) {
          const rests = computeMeasureRests([], score.beatsPerMeasure);
          if (rests.length > 0) {
            doc.setFillColor(45, 42, 38);
            doc.rect(bx + barWidth / 2 - 3, sy + lineGap, 6, 2.2, "F");
          }
        }

        // Sung lyric phrase or forensic calculus tag under staff
        if (measure.lyricPhrase) {
          doc.setFont("times", "italic");
          doc.setFontSize(6.5);
          doc.setTextColor(120, 75, 20);
          doc.text(measure.lyricPhrase.slice(0, 28), bx + 3, sy + staffHeight + 10);
        } else if (
          format === "conductor" &&
          engravingTier === "forensic" &&
          measure.calculus
        ) {
          doc.setFont("courier", "normal");
          doc.setFontSize(5.5);
          doc.setTextColor(95, 90, 84);
          doc.text(
            measure.calculus.symbolicBadge.slice(0, 26),
            bx + 3,
            sy + staffHeight + 10
          );
        }
      }
    });

    cursorY += systemHeight;
  }
}

export function exportScoreToPdf(
  score: GeneratedScore,
  format: "conductor" | "performer" = "conductor",
  engravingTier: EngravingTier = "conductor"
): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "letter",
  });

  drawScoreMovementOnPdf(
    doc,
    score,
    score.title,
    score.style.name,
    format,
    engravingTier,
    false
  );

  doc.save(`${sanitizeFilename(score.title)}-${format}.pdf`);
}

export function exportMultiActBookToPdf(args: {
  title: string;
  author: string;
  subtitle?: string;
  movements: Array<{
    act: string;
    sceneNumber: string;
    title: string;
    score: GeneratedScore;
  }>;
  format?: "conductor" | "performer";
  engravingTier?: EngravingTier;
}): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "letter",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Cover page
  doc.setFillColor(249, 247, 241);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setDrawColor(180, 148, 86);
  doc.setLineWidth(1.2);
  doc.rect(28, 28, pageWidth - 56, pageHeight - 56);

  doc.setFont("times", "bold");
  doc.setFontSize(26);
  doc.setTextColor(28, 25, 23);
  doc.text(args.title, pageWidth / 2, 190, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(14);
  doc.setTextColor(87, 83, 78);
  doc.text(args.author, pageWidth / 2, 222, { align: "center" });

  if (args.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(args.subtitle, pageWidth / 2, 252, { align: "center" });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(68, 64, 60);
  doc.text(
    `Complete Multi-Act Conservatory Score Book  ·  ${args.movements.length} Movement(s)`,
    pageWidth / 2,
    300,
    { align: "center" }
  );

  // Table of Contents
  let tocY = 344;
  args.movements.slice(0, 10).forEach((mv, idx) => {
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    doc.text(
      `${idx + 1}.  ${mv.act}, ${mv.sceneNumber} — ${mv.title} (${mv.score.keyRoot} ${mv.score.mode}, ♩=${mv.score.tempo})`,
      84,
      tocY
    );
    tocY += 18;
  });

  const format = args.format ?? "conductor";
  const tier = args.engravingTier ?? "conductor";

  args.movements.forEach((mv) => {
    drawScoreMovementOnPdf(
      doc,
      mv.score,
      `${mv.act}, ${mv.sceneNumber} — ${mv.title}`,
      `${args.title} · ${mv.score.style.name}`,
      format,
      tier,
      true
    );
  });

  doc.save(`${sanitizeFilename(args.title)}-complete-score-book.pdf`);
}
