import PDFDocument from "pdfkit";

export type PdfColumn = {
  label: string;
  width: number;
  align?: "left" | "center" | "right";
};

const MARGIN = 36;

export function createPdf(options?: { landscape?: boolean }): PDFKit.PDFDocument {
  return new PDFDocument({
    size: "A4",
    layout: options?.landscape === false ? "portrait" : "landscape",
    margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
    bufferPages: true,
    info: { Title: "GRC Pilot", Author: "GRC Pilot" },
  });
}

export function pdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

export function pdfDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function drawHeader(
  doc: PDFKit.PDFDocument,
  input: { title: string; subtitle?: string; entity: string; generatedBy: string },
): number {
  const width = doc.page.width - MARGIN * 2;

  doc.fillColor("#4338ca").fontSize(9).font("Helvetica-Bold").text("GRC PILOT", MARGIN, MARGIN);
  doc.fillColor("#111827").fontSize(20).text(input.title, MARGIN, MARGIN + 14, { width });
  if (input.subtitle) {
    doc.fillColor("#64748b").fontSize(10).font("Helvetica").text(input.subtitle, MARGIN, MARGIN + 42, { width });
  }

  doc
    .fillColor("#475569")
    .fontSize(9)
    .font("Helvetica")
    .text(`Entité : ${input.entity}`, MARGIN, MARGIN + 62, { width })
    .text(`Généré le ${pdfDate(new Date())} par ${input.generatedBy}`, MARGIN, MARGIN + 74, { width });

  const lineY = MARGIN + 92;
  doc.moveTo(MARGIN, lineY).lineTo(MARGIN + width, lineY).strokeColor("#e2e8f0").lineWidth(1).stroke();

  return lineY + 14;
}

export function drawFooter(doc: PDFKit.PDFDocument): void {
  const range = doc.bufferedPageRange();
  for (let index = range.start; index < range.start + range.count; index += 1) {
    doc.switchToPage(index);
    const width = doc.page.width - MARGIN * 2;
    const y = doc.page.height - 26;
    doc
      .fillColor("#94a3b8")
      .fontSize(8)
      .font("Helvetica")
      .text("GRC Pilot — document généré automatiquement", MARGIN, y, { width: width / 2 })
      .text(`Page ${index + 1} / ${range.count}`, MARGIN + width / 2, y, {
        width: width / 2,
        align: "right",
      });
  }
}

function truncate(doc: PDFKit.PDFDocument, text: string, width: number, size: number): string {
  doc.fontSize(size).font("Helvetica");
  if (doc.widthOfString(text) <= width - 8) return text;
  let value = text;
  while (value.length > 1 && doc.widthOfString(`${value}…`) > width - 8) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

export function drawTable(
  doc: PDFKit.PDFDocument,
  startY: number,
  columns: PdfColumn[],
  rows: string[][],
  options?: { rowHeight?: number; fontSize?: number; headerSize?: number },
): number {
  const rowHeight = options?.rowHeight ?? 20;
  const fontSize = options?.fontSize ?? 8;
  const headerSize = options?.headerSize ?? 8;
  const x = MARGIN;
  const bottom = doc.page.height - MARGIN - 12;
  let y = startY;

  const drawHead = () => {
    let cursor = x;
    doc.rect(x, y, columns.reduce((sum, column) => sum + column.width, 0), rowHeight).fill("#eef2ff");
    for (const column of columns) {
      doc
        .fillColor("#3730a3")
        .fontSize(headerSize)
        .font("Helvetica-Bold")
        .text(column.label, cursor + 4, y + 6, { width: column.width - 8, align: column.align ?? "left" });
      cursor += column.width;
    }
    y += rowHeight;
  };

  drawHead();

  rows.forEach((row, rowIndex) => {
    if (y + rowHeight > bottom) {
      doc.addPage();
      y = MARGIN;
      drawHead();
    }

    if (rowIndex % 2 === 1) {
      doc.rect(x, y, columns.reduce((sum, column) => sum + column.width, 0), rowHeight).fill("#f8fafc");
    }

    let cursor = x;
    row.forEach((cell, columnIndex) => {
      const column = columns[columnIndex];
      doc
        .fillColor("#334155")
        .fontSize(fontSize)
        .font("Helvetica")
        .text(truncate(doc, cell ?? "", column.width, fontSize), cursor + 4, y + 6, {
          width: column.width - 8,
          align: column.align ?? "left",
        });
      cursor += column.width;
    });

    doc
      .moveTo(x, y + rowHeight)
      .lineTo(x + columns.reduce((sum, column) => sum + column.width, 0), y + rowHeight)
      .strokeColor("#f1f5f9")
      .lineWidth(0.5)
      .stroke();

    y += rowHeight;
  });

  return y + 10;
}

export function drawSummary(
  doc: PDFKit.PDFDocument,
  y: number,
  items: Array<{ label: string; value: string }>,
): number {
  const width = doc.page.width - MARGIN * 2;
  const boxWidth = width / items.length;
  items.forEach((item, index) => {
    const x = MARGIN + index * boxWidth;
    doc.roundedRect(x + 2, y, boxWidth - 6, 46, 6).fill("#f8fafc");
    doc.fillColor("#64748b").fontSize(8).font("Helvetica").text(item.label, x + 12, y + 8, { width: boxWidth - 24 });
    doc.fillColor("#0f172a").fontSize(15).font("Helvetica-Bold").text(item.value, x + 12, y + 22, { width: boxWidth - 24 });
  });
  return y + 58;
}
