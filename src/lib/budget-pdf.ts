import { getIntlLocale } from '@/i18n/runtime';

import { categoryTotals, formatCents, summarize } from './budget';
import type { BudgetExportInput } from './budget-export';

/** Largeurs Helvetica (1/1000 em) des codes WinAnsi 32 à 255, d'après les métriques AFM standard. */
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
  278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
  584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556,
  833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278,
  278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222,
  500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500,
  500, 334, 260, 334, 584, 0, 556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000,
  667, 333, 1000, 0, 611, 0, 0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000,
  500, 333, 944, 0, 500, 500, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737,
  370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333,
  333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722,
  667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778,
  584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556,
  889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556,
  556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
];
const HELVETICA_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278,
  278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584,
  584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611,
  833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333,
  278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278,
  556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556,
  500, 389, 280, 389, 584, 0, 556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000,
  667, 333, 1000, 0, 611, 0, 0, 278, 278, 500, 500, 350, 556, 1000, 333, 1000,
  556, 333, 944, 0, 500, 556, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737,
  370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333,
  333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722,
  667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778,
  584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556,
  889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611,
  611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556,
];

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 42;
const CONTENT_W = PAGE_W - 2 * MARGIN;
const FOOTER = 26;

type Rgb = readonly [number, number, number];
const INK: Rgb = [0.133, 0.133, 0.133];
const MUTED: Rgb = [0.4, 0.4, 0.4];
const INCOME: Rgb = [0.059, 0.616, 0.525];
const EXPENSE: Rgb = [0.91, 0.118, 0.306];
const INCOME_TINT: Rgb = [0.882, 0.98, 0.961];
const EXPENSE_TINT: Rgb = [0.988, 0.906, 0.925];
const TRACK: Rgb = [0.933, 0.945, 0.957];
const RULE: Rgb = [0.85, 0.87, 0.89];

/** Caractères de Windows-1252 hors Latin-1 : la police standard les connaît sous ces codes. */
const WIN_ANSI_EXTRA: Record<string, number> = {
  '€': 0x80,
  '‚': 0x82,
  ƒ: 0x83,
  '„': 0x84,
  '…': 0x85,
  '†': 0x86,
  '‡': 0x87,
  ˆ: 0x88,
  '‰': 0x89,
  Š: 0x8a,
  '‹': 0x8b,
  Œ: 0x8c,
  Ž: 0x8e,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  '˜': 0x98,
  '™': 0x99,
  š: 0x9a,
  '›': 0x9b,
  œ: 0x9c,
  ž: 0x9e,
  Ÿ: 0x9f,
};
/** Espaces fines et signe moins d'`Intl` : absents de la police, remplacés par un équivalent. */
const SUBSTITUTES: Record<string, string> = {
  ' ': ' ',
  ' ': ' ',
  ' ': ' ',
  '−': '-',
  '‐': '-',
  '‑': '-',
};

/** Codes WinAnsi d'un texte. Un caractère que la police n'a pas devient « ? », jamais un trou. */
function winAnsi(text: string): number[] {
  const codes: number[] = [];
  for (const raw of text.normalize('NFC')) {
    const char = SUBSTITUTES[raw] ?? raw;
    const code = char.codePointAt(0) ?? 63;
    if (WIN_ANSI_EXTRA[char] !== undefined) codes.push(WIN_ANSI_EXTRA[char]);
    else if ((code >= 32 && code < 127) || (code >= 0xa0 && code <= 0xff))
      codes.push(code);
    else if (code === 9 || code === 10 || code === 13) codes.push(32);
    else codes.push(63);
  }
  return codes;
}

type Font = 'regular' | 'bold';

function widthOf(codes: number[], size: number, font: Font): number {
  const table = font === 'bold' ? HELVETICA_BOLD : HELVETICA;
  return (
    codes.reduce((sum, code) => sum + (table[code - 32] ?? 556), 0) *
    (size / 1000)
  );
}

/** Chaîne PDF en ASCII pur : octets au-delà de 127 en octal, parenthèses et barre échappées. */
function pdfString(codes: number[]): string {
  let out = '(';
  for (const code of codes) {
    if (code === 0x28 || code === 0x29 || code === 0x5c)
      out += `\\${String.fromCharCode(code)}`;
    else if (code < 32 || code > 126)
      out += `\\${code.toString(8).padStart(3, '0')}`;
    else out += String.fromCharCode(code);
  }
  return `${out})`;
}

const num = (value: number) => {
  const fixed = value.toFixed(2);
  return fixed.replace(/\.?0+$/, '') || '0';
};
const rgb = (color: Rgb) => color.map(num).join(' ');

type TextOptions = {
  size?: number;
  font?: Font;
  color?: Rgb;
  align?: 'left' | 'right';
  /** Largeur maximale : au-delà, le texte est raccourci avec « … ». */
  maxWidth?: number;
};

function createPages() {
  const pages: string[][] = [];
  let ops: string[] = [];
  /** Haut de la zone encore libre, en points depuis le bas de la page. */
  let top = 0;
  const newPage = () => {
    ops = [];
    pages.push(ops);
    top = PAGE_H - MARGIN;
  };
  newPage();

  const rect = (x: number, y: number, w: number, h: number, color: Rgb) => {
    if (w <= 0 || h <= 0) return;
    ops.push(`${rgb(color)} rg ${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`);
  };

  const text = (
    value: string,
    x: number,
    baseline: number,
    options: TextOptions = {},
  ) => {
    const size = options.size ?? 10;
    const font = options.font ?? 'regular';
    let codes = winAnsi(value);
    if (
      options.maxWidth !== undefined &&
      widthOf(codes, size, font) > options.maxWidth
    ) {
      const ellipsis = winAnsi('…');
      while (
        codes.length > 0 &&
        widthOf([...codes, ...ellipsis], size, font) > options.maxWidth
      )
        codes = codes.slice(0, -1);
      codes = [...codes, ...ellipsis];
    }
    const left = options.align === 'right' ? x - widthOf(codes, size, font) : x;
    ops.push(
      `BT ${rgb(options.color ?? INK)} rg /${font === 'bold' ? 'F2' : 'F1'} ${num(size)} Tf ${num(left)} ${num(baseline)} Td ${pdfString(codes)} Tj ET`,
    );
  };

  /** Réserve `height` points sous le curseur, sur une nouvelle page s'il n'y a plus la place. */
  const reserve = (height: number): number => {
    if (top - height < MARGIN + FOOTER) newPage();
    const y = top;
    top -= height;
    return y;
  };

  return {
    pages,
    rect,
    text,
    reserve,
    gap: (height: number) => {
      top -= height;
    },
    newPage,
  };
}

function utf16Hex(value: string): string {
  let hex = 'FEFF';
  for (let i = 0; i < value.length; i += 1)
    hex += value.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return `<${hex}>`;
}

/** Assemble les objets PDF : catalogue, pages, deux polices standard, flux de contenu, xref. */
function assemble(pageStreams: string[], title: string): Uint8Array {
  const objects: string[] = [];
  const pageIds = pageStreams.map((_, i) => 5 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  objects[3] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pageStreams.forEach((stream, i) => {
    const id = pageIds[i];
    objects[id] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(PAGE_W)} ${num(PAGE_H)}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`;
    objects[id + 1] =
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  const infoId = objects.length;
  objects[infoId] = `<< /Title ${utf16Hex(title)} /Producer (AAVIE) >>`;

  // Tout est ASCII : un caractère = un octet, donc les positions se comptent sur la chaîne.
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = out.length;
    out += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1)
    out += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i += 1) bytes[i] = out.charCodeAt(i);
  return bytes;
}

/**
 * Bilan PDF de la période, au format A4 : résumé, évolution sur 12 mois (colonnes et tableau),
 * catégories, opérations. Même contenu que le bilan PDF du site.
 *
 * ⚠️ Écrit à la main, sans dépendance : `expo-print` est un module natif, il aurait demandé un
 * nouveau build des stores. Les deux polices standard des lecteurs PDF (Helvetica, Helvetica-Bold)
 * suffisent : elles couvrent le français, l'espagnol, le portugais et le créole haïtien, et le
 * signe €. Rien n'est intégré, le fichier reste léger.
 */
export function buildBudgetPdf(input: BudgetExportInput): Uint8Array {
  const t = input.translate;
  const locale = getIntlLocale();
  const shortMonth = input.monthShortLabel ?? ((key: string) => key.slice(5));
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const dateFormat = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const formatDate = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return dateFormat.format(Date.UTC(y, m - 1, d));
  };
  const doc = createPages();
  const right = MARGIN + CONTENT_W;

  const sectionTitle = (label: string) => {
    const y = doc.reserve(30);
    doc.text(label, MARGIN, y - 18, { size: 13, font: 'bold' });
  };
  const rule = (y: number) => doc.rect(MARGIN, y, CONTENT_W, 0.6, RULE);

  // En-tête
  let y = doc.reserve(46);
  doc.text(t('Bilan du budget'), MARGIN, y - 20, { size: 20, font: 'bold' });
  doc.text(input.periodLabel, MARGIN, y - 38, { size: 11, color: MUTED });

  // Résumé
  const summary = summarize(input.entries);
  y = doc.reserve(76);
  const boxGap = 10;
  const boxW = (CONTENT_W - 2 * boxGap) / 3;
  const boxes: [string, number, Rgb, Rgb][] = [
    ['Revenus', summary.incomeCents, INCOME_TINT, INCOME],
    ['Dépenses', summary.expenseCents, EXPENSE_TINT, EXPENSE],
    ['Solde', summary.balanceCents, TRACK, INK],
  ];
  boxes.forEach(([label, cents, fill, ink], i) => {
    const x = MARGIN + i * (boxW + boxGap);
    doc.rect(x, y - 66, boxW, 56, fill);
    doc.text(t(label), x + 12, y - 30, {
      size: 9,
      color: MUTED,
      maxWidth: boxW - 24,
    });
    doc.text(formatCents(cents), x + 12, y - 50, {
      size: 14,
      font: 'bold',
      color: ink,
      maxWidth: boxW - 24,
    });
  });

  // Évolution sur 12 mois
  sectionTitle(t('Recettes et dépenses sur 12 mois'));
  y = doc.reserve(18);
  const legend = (x: number, label: string, color: Rgb) => {
    doc.rect(x, y - 10, 8, 8, color);
    doc.text(label, x + 12, y - 9, { size: 9, color: MUTED });
    return x + 12 + widthOf(winAnsi(label), 9, 'regular') + 18;
  };
  legend(legend(MARGIN, t('Recettes'), INCOME), t('Dépenses'), EXPENSE);

  const chartH = 120;
  y = doc.reserve(chartH + 20);
  const base = y - chartH;
  const max = Math.max(
    1,
    ...input.months.flatMap((m) => [m.incomeCents, m.expenseCents]),
  );
  const slot = CONTENT_W / Math.max(1, input.months.length);
  const barW = Math.min(12, slot * 0.3);
  doc.rect(MARGIN, base, CONTENT_W, 0.6, RULE);
  input.months.forEach((month, i) => {
    const center = MARGIN + slot * i + slot / 2;
    doc.rect(
      center - barW - 1,
      base,
      barW,
      (month.incomeCents / max) * (chartH - 6),
      INCOME,
    );
    doc.rect(
      center + 1,
      base,
      barW,
      (month.expenseCents / max) * (chartH - 6),
      EXPENSE,
    );
    const label = shortMonth(month.key);
    const width = Math.min(widthOf(winAnsi(label), 8, 'regular'), slot - 2);
    doc.text(label, center - width / 2, base - 12, {
      size: 8,
      color: MUTED,
      maxWidth: slot - 2,
    });
  });

  const cols = [MARGIN, right - 220, right - 110, right];
  const monthRow = (cells: [string, string, string, string], bold = false) => {
    const rowY = doc.reserve(16);
    const options = {
      size: 9,
      font: bold ? ('bold' as const) : ('regular' as const),
    };
    doc.text(cells[0], cols[0], rowY - 11, {
      ...options,
      maxWidth: cols[1] - cols[0] - 90,
    });
    doc.text(cells[1], cols[1], rowY - 11, { ...options, align: 'right' });
    doc.text(cells[2], cols[2], rowY - 11, { ...options, align: 'right' });
    doc.text(cells[3], cols[3], rowY - 11, { ...options, align: 'right' });
    rule(rowY - 15);
  };
  doc.gap(6);
  monthRow([t('Mois'), t('Recettes'), t('Dépenses'), t('Solde')], true);
  for (const month of input.months)
    monthRow([
      input.monthLabel(month.key),
      formatCents(month.incomeCents),
      formatCents(month.expenseCents),
      formatCents(month.incomeCents - month.expenseCents),
    ]);

  // Catégories
  for (const kind of ['expense', 'income'] as const) {
    const { rows, totalCents } = categoryTotals(input.entries, kind);
    if (rows.length === 0) continue;
    doc.gap(10);
    sectionTitle(
      t(
        kind === 'expense'
          ? 'Dépenses par catégorie'
          : 'Recettes par catégorie',
      ),
    );
    const color = kind === 'expense' ? EXPENSE : INCOME;
    for (const row of rows) {
      const rowY = doc.reserve(28);
      const share = totalCents > 0 ? row.cents / totalCents : 0;
      const amount = `${formatCents(row.cents)} · ${percent.format(share)}`;
      const amountWidth = widthOf(winAnsi(amount), 9, 'regular');
      doc.text(row.label, MARGIN, rowY - 10, {
        size: 9,
        maxWidth: CONTENT_W - amountWidth - 12,
      });
      doc.text(amount, right, rowY - 10, { size: 9, align: 'right' });
      doc.rect(MARGIN, rowY - 20, CONTENT_W, 5, TRACK);
      doc.rect(MARGIN, rowY - 20, CONTENT_W * share, 5, color);
    }
  }

  // Opérations
  doc.gap(10);
  sectionTitle(t('Opérations'));
  const opCols = {
    date: MARGIN,
    label: MARGIN + 70,
    category: MARGIN + 300,
    amount: right,
  };
  const header = () => {
    const rowY = doc.reserve(18);
    const bold = { size: 9, font: 'bold' as const };
    doc.text(t('Date'), opCols.date, rowY - 12, bold);
    doc.text(t('Libellé'), opCols.label, rowY - 12, bold);
    doc.text(t('Catégorie'), opCols.category, rowY - 12, bold);
    doc.text(t('Montant'), opCols.amount, rowY - 12, {
      ...bold,
      align: 'right',
    });
    rule(rowY - 16);
  };
  header();
  if (input.entries.length === 0) {
    const rowY = doc.reserve(18);
    doc.text(t('Aucune opération'), MARGIN, rowY - 12, {
      size: 9,
      color: MUTED,
    });
  }
  let page = doc.pages.length;
  for (const entry of input.entries) {
    let rowY = doc.reserve(16);
    if (doc.pages.length !== page) {
      // Nouvelle page : on y répète l'en-tête du tableau, puis on reprend la ligne.
      page = doc.pages.length;
      doc.gap(-16);
      header();
      rowY = doc.reserve(16);
    }
    const income = entry.kind === 'income';
    doc.text(formatDate(entry.dateISO), opCols.date, rowY - 11, {
      size: 9,
      color: MUTED,
    });
    doc.text(entry.label, opCols.label, rowY - 11, {
      size: 9,
      maxWidth: opCols.category - opCols.label - 10,
    });
    doc.text(entry.category, opCols.category, rowY - 11, {
      size: 9,
      color: MUTED,
      maxWidth: opCols.amount - opCols.category - 90,
    });
    doc.text(
      formatCents(
        income ? entry.amountCents : -entry.amountCents,
        income ? '+' : undefined,
      ),
      opCols.amount,
      rowY - 11,
      {
        size: 9,
        font: 'bold',
        color: income ? INCOME : INK,
        align: 'right',
      },
    );
    rule(rowY - 15);
  }

  // Pied de page : AAVIE, période, numéro de page
  const total = doc.pages.length;
  const footer = (ops: string[], index: number) => {
    const line = (value: string, x: number, align: 'left' | 'right') => {
      const codes = winAnsi(value);
      const left = align === 'right' ? x - widthOf(codes, 8, 'regular') : x;
      ops.push(
        `BT ${rgb(MUTED)} rg /F1 8 Tf ${num(left)} ${num(MARGIN - 6)} Td ${pdfString(codes)} Tj ET`,
      );
    };
    line(
      `AAVIE · ${t('Bilan du budget')} · ${input.periodLabel}`,
      MARGIN,
      'left',
    );
    line(`${index + 1} / ${total}`, right, 'right');
  };
  doc.pages.forEach(footer);

  return assemble(
    doc.pages.map((ops) => ops.join('\n')),
    `${t('Bilan du budget')} · ${input.periodLabel}`,
  );
}
