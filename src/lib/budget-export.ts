import {
  categoryTotals,
  KIND_LABEL,
  summarize,
  type BudgetEntry,
  type MonthTotal,
} from './budget';

/**
 * Exports du budget (CSV et classeur Excel ; le bilan PDF est dans `budget-pdf.ts`), produits sur l'appareil à partir des opérations déjà
 * synchronisées : rien ne part vers un serveur. Mêmes colonnes et mêmes règles que les exports du
 * site (`site_aavie/src/lib/budget-export.ts`), pour qu'un fichier se lise de la même façon d'où
 * qu'il vienne.
 *
 * ⚠️ Aucune dépendance : le classeur est écrit à la main (archive ZIP non compressée + XML). Une
 * bibliothèque native aurait déplacé l'empreinte `fingerprint` et empêché la livraison par mise à
 * jour OTA aux versions déjà installées.
 */
export type Translate = (text: string) => string;

export type BudgetExportInput = {
  /** Opérations de la période choisie (liste, résumé, catégories). */
  entries: readonly BudgetEntry[];
  /** Évolution sur 12 mois, déjà calculée par l'écran. */
  months: readonly MonthTotal[];
  periodLabel: string;
  monthLabel: (key: string) => string;
  /** Nom court du mois (« déc. »), sous les colonnes du bilan PDF. */
  monthShortLabel?: (key: string) => string;
  translate: Translate;
};

const euros = (cents: number) => Math.round(cents) / 100;

function frenchDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Libellé et catégorie sont du texte libre : un « ; » ou un retour à la ligne décalerait les
 * colonnes, et une valeur qui commence par = + - @ serait exécutée comme une formule à l'ouverture.
 */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildBudgetCsv(input: BudgetExportInput): string {
  const t = input.translate;
  const header = [
    t('Date'),
    t('Libellé'),
    t('Catégorie'),
    t('Type'),
    t('Montant'),
  ]
    .map(csvCell)
    .join(';');
  const lines = input.entries.map((entry) =>
    [
      frenchDate(entry.dateISO),
      csvCell(entry.label),
      csvCell(entry.category),
      csvCell(t(KIND_LABEL[entry.kind])),
      (entry.kind === 'income'
        ? euros(entry.amountCents)
        : -euros(entry.amountCents)
      )
        .toFixed(2)
        .replace('.', ','),
    ].join(';'),
  );
  // BOM : sans lui, Excel lit l'UTF-8 comme du Windows-1252 et casse les accents.
  return `﻿${[header, ...lines].join('\r\n')}\r\n`;
}

// --- Classeur Excel ---------------------------------------------------------------------------

type Cell =
  | { text: string; bold?: boolean }
  | { money: number; bold?: boolean }
  | { date: string }
  | { percent: number }
  | null;

/** Styles déclarés dans `styles.xml` : 0 normal, 1 gras, 2 euros, 3 date, 4 pourcentage, 5 euros gras. */
function styleOf(cell: NonNullable<Cell>): number {
  if ('date' in cell) return 3;
  if ('percent' in cell) return 4;
  if ('money' in cell) return cell.bold ? 5 : 2;
  return cell.bold ? 1 : 0;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

/** Numéro de série Excel d'une date `AAAA-MM-JJ` (jours depuis le 30/12/1899, sans fuseau). */
function excelSerial(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(
    (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000,
  );
}

function sheetXml(rows: Cell[][], widths: number[]): string {
  const cols = widths
    .map(
      (w, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`,
    )
    .join('');
  const body = rows
    .map((row, r) => {
      const cells = row
        .map((cell, c) => {
          if (!cell) return '';
          const ref = `${columnName(c)}${r + 1}`;
          const s = styleOf(cell);
          if ('text' in cell)
            // Toujours une chaîne en ligne, jamais une formule : « =HYPERLINK(…) » reste du texte.
            return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(cell.text)}</t></is></c>`;
          const value =
            'date' in cell
              ? excelSerial(cell.date)
              : 'percent' in cell
                ? cell.percent
                : cell.money;
          return `<c r="${ref}" s="${s}"><v>${value}</v></c>`;
        })
        .join('');
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${body}</sheetData></worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** Nom de feuille valide pour Excel : 31 caractères, sans `[]:*?/\`. */
function sheetName(raw: string): string {
  return (
    raw
      .replace(/[[\]:*?/\\]/g, ' ')
      .trim()
      .slice(0, 31) || 'Feuille'
  );
}

export function buildBudgetXlsx(input: BudgetExportInput): Uint8Array {
  const t = input.translate;
  const head = (text: string): Cell => ({ text: t(text), bold: true });
  const summary = summarize(input.entries);

  const summaryRows: Cell[][] = [
    [{ text: t('Bilan du budget'), bold: true }],
    [{ text: input.periodLabel }],
    [],
    [head('Revenus'), { money: euros(summary.incomeCents) }],
    [head('Dépenses'), { money: euros(summary.expenseCents) }],
    [head('Solde'), { money: euros(summary.balanceCents), bold: true }],
    [],
    [head('Mois'), head('Recettes'), head('Dépenses'), head('Solde')],
    ...input.months.map((m): Cell[] => [
      { text: input.monthLabel(m.key) },
      { money: euros(m.incomeCents) },
      { money: euros(m.expenseCents) },
      { money: euros(m.incomeCents - m.expenseCents) },
    ]),
  ];

  const operationRows: Cell[][] = [
    [
      head('Date'),
      head('Libellé'),
      head('Catégorie'),
      head('Type'),
      head('Montant'),
    ],
    ...input.entries.map((entry): Cell[] => [
      { date: entry.dateISO },
      { text: entry.label },
      { text: entry.category },
      { text: t(KIND_LABEL[entry.kind]) },
      {
        money:
          entry.kind === 'income'
            ? euros(entry.amountCents)
            : -euros(entry.amountCents),
      },
    ]),
  ];

  const categoryRows: Cell[][] = (['expense', 'income'] as const).flatMap(
    (kind) => {
      const { rows, totalCents } = categoryTotals(input.entries, kind);
      if (rows.length === 0) return [];
      return [
        [
          head(
            kind === 'expense'
              ? 'Dépenses par catégorie'
              : 'Recettes par catégorie',
          ),
          head('Montant'),
          head('Part'),
        ],
        ...rows.map((row): Cell[] => [
          { text: row.label },
          { money: euros(row.cents) },
          { percent: totalCents > 0 ? row.cents / totalCents : 0 },
        ]),
        [],
      ];
    },
  );

  const sheets = [
    {
      name: sheetName(t('Résumé')),
      xml: sheetXml(summaryRows, [28, 16, 16, 16]),
    },
    {
      name: sheetName(t('Opérations')),
      xml: sheetXml(operationRows, [12, 36, 22, 12, 14]),
    },
    {
      name: sheetName(t('Par catégorie')),
      xml: sheetXml(
        categoryRows.length > 0
          ? categoryRows
          : [[{ text: t('Aucune opération') }]],
        [30, 16, 10],
      ),
    },
  ];

  const files: [string, string][] = [
    [
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join('')}</Types>`,
    ],
    [
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets
        .map(
          (s, i) =>
            `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
        )
        .join('')}</sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join(
          '',
        )}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', STYLES_XML],
    ...sheets.map((s, i): [string, string] => [
      `xl/worksheets/sheet${i + 1}.xml`,
      s.xml,
    ]),
  ];
  return zipStored(files.map(([name, text]) => [name, utf8(text)]));
}

// --- Archive ZIP (entrées stockées, sans compression) ------------------------------------------

function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function zipStored(files: [string, Uint8Array][]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, data] of files) {
    const nameBytes = utf8(name);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // noms en UTF-8
    lv.setUint16(8, 0, true); // stocké
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    chunks.push(local, data);

    const entry = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    entry.set(nameBytes, 46);
    central.push(entry);
    offset += local.length + data.length;
  }
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const parts = [...chunks, ...central, end];
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let position = 0;
  for (const part of parts) {
    out.set(part, position);
    position += part.length;
  }
  return out;
}

export function budgetFileName(
  periodKey: string | null,
  extension: 'csv' | 'xlsx' | 'pdf',
): string {
  return `budget-${periodKey ?? 'tout'}.${extension}`;
}
