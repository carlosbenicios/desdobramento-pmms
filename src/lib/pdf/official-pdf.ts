import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';

export interface OfficialPdfSection {
  heading: string;
  paragraphs?: string[];
  table?: {
    headers: string[];
    rows: string[][];
    colWidths?: number[];
  };
}

export interface OfficialPdfPayload {
  docKind:
    | 'mapa_estrategico'
    | 'ficha_tecnica'
    | 'plano_setorial'
    | 'plano_operacional'
    | 'plano_acao_5w2h'
    | 'relatorio_evidencias'
    | 'relatorio_parcial';
  docCode: string;
  docTypeLabel: string;
  title: string;
  unitHeader: string;
  cycleName: string;
  statusLabel?: string;
  metadata: Array<{ label: string; value: string }>;
  sections: OfficialPdfSection[];
  validationTrail?: Array<{
    step: string;
    actor: string;
    unit: string;
    timestamp: string;
    notes?: string;
  }>;
  filename?: string;
}

const NAVY = rgb(11 / 255, 31 / 255, 58 / 255);
const NAVY_MID = rgb(16 / 255, 42 / 255, 76 / 255);
const GOLD = rgb(200 / 255, 155 / 255, 60 / 255);
const SLATE_DARK = rgb(15 / 255, 23 / 255, 42 / 255);
const SLATE_TEXT = rgb(51 / 255, 65 / 255, 85 / 255);
const SLATE_MUTED = rgb(100 / 255, 116 / 255, 139 / 255);
const BORDER = rgb(203 / 255, 213 / 255, 225 / 255);
const BG_SOFT = rgb(248 / 255, 250 / 255, 252 / 255);
const WHITE = rgb(1, 1, 1);

/**
 * Sanitizes text to WinAnsi-safe Latin-1 characters supported by StandardFonts.
 */
function safeText(raw: string | number | undefined | null): string {
  if (raw === undefined || raw === null) return '';
  return String(raw)
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2194/g, '<->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = safeText(text);
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break overly long tokens cleanly
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let slice = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
            slice += ch;
          } else {
            if (slice) lines.push(slice);
            slice = ch;
          }
        }
        current = slice;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export async function generateOfficialPdfBuffer(
  payload: OfficialPdfPayload
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(safeText(payload.title));
  pdfDoc.setAuthor('Policia Militar de Mato Grosso do Sul (PMMS) - SisGEGov');
  pdfDoc.setSubject(safeText(payload.docTypeLabel));

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let crestImage: PDFImage | null = null;
  try {
    const crestPath = path.join(process.cwd(), 'public', 'brasao-pmms.png');
    if (fs.existsSync(crestPath)) {
      const pngBytes = fs.readFileSync(crestPath);
      crestImage = await pdfDoc.embedPng(pngBytes);
    }
  } catch {
    crestImage = null;
  }

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 42;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = 58;

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  const drawHeader = (p: PDFPage, isFirst: boolean) => {
    const bannerH = isFirst ? 76 : 44;
    p.drawRectangle({
      x: 0,
      y: pageHeight - bannerH,
      width: pageWidth,
      height: bannerH,
      color: NAVY,
    });
    p.drawRectangle({
      x: 0,
      y: pageHeight - bannerH - 3,
      width: pageWidth,
      height: 3,
      color: GOLD,
    });

    const textStartX = crestImage ? marginX + (isFirst ? 44 : 30) : marginX;
    if (crestImage) {
      const imgH = isFirst ? 48 : 28;
      const imgW = (crestImage.width / crestImage.height) * imgH;
      p.drawImage(crestImage, {
        x: marginX,
        y: pageHeight - bannerH + (bannerH - imgH) / 2,
        width: imgW,
        height: imgH,
      });
    }

    if (isFirst) {
      p.drawText(
        safeText(
          'ESTADO DE MATO GROSSO DO SUL - SEJUSP - POLICIA MILITAR (PMMS)'
        ),
        {
          x: textStartX,
          y: pageHeight - 24,
          size: 8.5,
          font: fontBold,
          color: GOLD,
        }
      );
      p.drawText(safeText(payload.unitHeader), {
        x: textStartX,
        y: pageHeight - 40,
        size: 10.5,
        font: fontBold,
        color: WHITE,
      });
      p.drawText(
        safeText(
          `${payload.docTypeLabel}  |  Ciclo: ${payload.cycleName}  |  Codigo: ${payload.docCode}`
        ),
        {
          x: textStartX,
          y: pageHeight - 58,
          size: 8.5,
          font: fontRegular,
          color: rgb(203 / 255, 213 / 255, 225 / 255),
        }
      );
    } else {
      p.drawText(
        safeText(`PMMS - SisGEGov/PoC  |  ${payload.docTypeLabel}`),
        {
          x: textStartX,
          y: pageHeight - 20,
          size: 8.5,
          font: fontBold,
          color: WHITE,
        }
      );
      p.drawText(
        safeText(`Codigo: ${payload.docCode}  |  ${payload.cycleName}`),
        {
          x: textStartX,
          y: pageHeight - 33,
          size: 8,
          font: fontRegular,
          color: GOLD,
        }
      );
    }

    return pageHeight - bannerH - 22;
  };

  const addPage = () => {
    const isFirst = pages.length === 0;
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    pages.push(page);
    y = drawHeader(page, isFirst);
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < bottomLimit) {
      addPage();
    }
  };

  addPage();

  // Document Title Block
  const titleLines = wrapText(payload.title, fontBold, 13, contentWidth - 16);
  const titleBlockH = titleLines.length * 17 + (payload.statusLabel ? 26 : 14);
  ensureSpace(titleBlockH + 10);
  page.drawRectangle({
    x: marginX,
    y: y - titleBlockH,
    width: contentWidth,
    height: titleBlockH,
    color: BG_SOFT,
    borderColor: BORDER,
    borderWidth: 0.8,
  });
  page.drawRectangle({
    x: marginX,
    y: y - titleBlockH,
    width: 4,
    height: titleBlockH,
    color: GOLD,
  });

  let ty = y - 16;
  for (const line of titleLines) {
    page.drawText(line, {
      x: marginX + 12,
      y: ty,
      size: 13,
      font: fontBold,
      color: NAVY,
    });
    ty -= 17;
  }
  if (payload.statusLabel) {
    page.drawText(safeText(`Situacao Institucional: ${payload.statusLabel}`), {
      x: marginX + 12,
      y: ty - 2,
      size: 8.5,
      font: fontBold,
      color: NAVY_MID,
    });
  }
  y -= titleBlockH + 14;

  // Metadata 2-Column Grid
  if (payload.metadata.length > 0) {
    const colW = contentWidth / 2;
    for (let i = 0; i < payload.metadata.length; i += 2) {
      const left = payload.metadata[i];
      const right = payload.metadata[i + 1];
      const leftLines = wrapText(left.value, fontRegular, 8.5, colW - 14);
      const rightLines = right
        ? wrapText(right.value, fontRegular, 8.5, colW - 14)
        : [];
      const maxLines = Math.max(leftLines.length, rightLines.length, 1);
      const rowH = maxLines * 11.5 + 18;
      ensureSpace(rowH);

      // Left cell
      page.drawRectangle({
        x: marginX,
        y: y - rowH,
        width: right ? colW : contentWidth,
        height: rowH,
        color: WHITE,
        borderColor: BORDER,
        borderWidth: 0.6,
      });
      page.drawText(safeText(left.label.toUpperCase()), {
        x: marginX + 7,
        y: y - 11,
        size: 7,
        font: fontBold,
        color: SLATE_MUTED,
      });
      let ly = y - 22;
      for (const ln of leftLines) {
        page.drawText(ln, {
          x: marginX + 7,
          y: ly,
          size: 8.5,
          font: fontRegular,
          color: SLATE_DARK,
        });
        ly -= 11.5;
      }

      // Right cell
      if (right) {
        page.drawRectangle({
          x: marginX + colW,
          y: y - rowH,
          width: colW,
          height: rowH,
          color: WHITE,
          borderColor: BORDER,
          borderWidth: 0.6,
        });
        page.drawText(safeText(right.label.toUpperCase()), {
          x: marginX + colW + 7,
          y: y - 11,
          size: 7,
          font: fontBold,
          color: SLATE_MUTED,
        });
        let ry = y - 22;
        for (const ln of rightLines) {
          page.drawText(ln, {
            x: marginX + colW + 7,
            y: ry,
            size: 8.5,
            font: fontRegular,
            color: SLATE_DARK,
          });
          ry -= 11.5;
        }
      }

      y -= rowH;
    }
    y -= 14;
  }

  // Sections
  const drawSectionHeading = (heading: string) => {
    ensureSpace(28);
    page.drawRectangle({
      x: marginX,
      y: y - 18,
      width: contentWidth,
      height: 18,
      color: NAVY_MID,
    });
    page.drawText(safeText(heading.toUpperCase()), {
      x: marginX + 8,
      y: y - 12.5,
      size: 8.5,
      font: fontBold,
      color: WHITE,
    });
    y -= 25;
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    colWidths?: number[]
  ) => {
    const count = headers.length;
    const widths =
      colWidths && colWidths.length === count
        ? colWidths.map((pct) => (pct / 100) * contentWidth)
        : headers.map(() => contentWidth / count);

    const drawHeaderRow = () => {
      const headerH = 20;
      ensureSpace(headerH + 16);
      let cx = marginX;
      headers.forEach((h, idx) => {
        page.drawRectangle({
          x: cx,
          y: y - headerH,
          width: widths[idx],
          height: headerH,
          color: BG_SOFT,
          borderColor: BORDER,
          borderWidth: 0.6,
        });
        const lines = wrapText(h, fontBold, 7.5, widths[idx] - 8);
        page.drawText(lines[0] || '', {
          x: cx + 4,
          y: y - 13,
          size: 7.5,
          font: fontBold,
          color: NAVY,
        });
        cx += widths[idx];
      });
      y -= headerH;
    };

    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      const wrappedCells = row.map((cell, cIdx) =>
        wrapText(cell, fontRegular, 8, widths[cIdx] - 8)
      );
      const maxLines = Math.max(...wrappedCells.map((c) => c.length), 1);
      const rowH = maxLines * 10.5 + 9;
      if (y - rowH < bottomLimit) {
        addPage();
        drawHeaderRow();
      }
      let cx = marginX;
      const fill = rIdx % 2 === 1 ? BG_SOFT : WHITE;
      wrappedCells.forEach((lines, cIdx) => {
        page.drawRectangle({
          x: cx,
          y: y - rowH,
          width: widths[cIdx],
          height: rowH,
          color: fill,
          borderColor: BORDER,
          borderWidth: 0.5,
        });
        let cy = y - 11.5;
        for (const ln of lines) {
          page.drawText(ln, {
            x: cx + 4,
            y: cy,
            size: 8,
            font: cIdx === 0 ? fontBold : fontRegular,
            color: cIdx === 0 ? SLATE_DARK : SLATE_TEXT,
          });
          cy -= 10.5;
        }
        cx += widths[cIdx];
      });
      y -= rowH;
    });
    y -= 12;
  };

  for (const sec of payload.sections) {
    drawSectionHeading(sec.heading);
    if (sec.paragraphs) {
      for (const pText of sec.paragraphs) {
        const lines = wrapText(pText, fontRegular, 9, contentWidth - 4);
        const h = lines.length * 12.5 + 5;
        ensureSpace(h);
        for (const ln of lines) {
          page.drawText(ln, {
            x: marginX + 2,
            y,
            size: 9,
            font: fontRegular,
            color: SLATE_TEXT,
          });
          y -= 12.5;
        }
        y -= 4;
      }
    }
    if (sec.table && sec.table.rows.length > 0) {
      drawTable(sec.table.headers, sec.table.rows, sec.table.colWidths);
    }
  }

  // Validation Trail
  if (payload.validationTrail && payload.validationTrail.length > 0) {
    drawSectionHeading('Historico de Validacoes e Rastreabilidade (SisGEGov/PMMS)');
    drawTable(
      ['Etapa', 'Responsavel / Ator', 'Unidade', 'Data / Hora', 'Parecer / Registro'],
      payload.validationTrail.map((v) => [
        v.step,
        v.actor,
        v.unit,
        v.timestamp,
        v.notes || '-',
      ]),
      [15, 22, 13, 16, 34]
    );
  }

  // Footer on all pages with traceability code & timestamp
  const generatedAt = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Campo_Grande',
  });
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: marginX, y: 40 },
      end: { x: pageWidth - marginX, y: 40 },
      thickness: 0.7,
      color: BORDER,
    });
    p.drawText(
      safeText(
        `SisGEGov/PMMS (PoC) | Doc: ${payload.docCode} | Emitido em ${generatedAt}`
      ),
      {
        x: marginX,
        y: 26,
        size: 7.5,
        font: fontRegular,
        color: SLATE_MUTED,
      }
    );
    const pageLabel = `Pagina ${idx + 1} de ${pages.length}`;
    const labelWidth = fontBold.widthOfTextAtSize(pageLabel, 7.5);
    p.drawText(pageLabel, {
      x: pageWidth - marginX - labelWidth,
      y: 26,
      size: 7.5,
      font: fontBold,
      color: NAVY,
    });
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
