import type { BudgetEntry, BudgetKind } from './sync-types';
import { getIntlLocale } from '@/i18n/runtime';

export type { BudgetEntry, BudgetKind } from './sync-types';

export const INCOME_CATEGORIES = [
  'Salaire',
  'Prestations',
  'Pension',
  'Autres revenus',
] as const;

export const EXPENSE_CATEGORIES = [
  'Logement',
  'Alimentation',
  'Transport',
  'Santé',
  'Factures',
  'Loisirs',
  'Autres dépenses',
] as const;

export const KIND_LABEL: Record<BudgetKind, string> = {
  income: 'Revenu',
  expense: 'Dépense',
};

/** `numeric(10,2)` côté Supabase : 99 999 999,99 € au maximum. */
export const MAX_CENTS = 9_999_999_999;
export const LABEL_MAX = 190;

/**
 * « 12,5 », « 12.50 », « 1 200,00 » → centimes entiers. Jamais de flottant : 0,1 + 0,2 ne fait
 * pas 0,3 et un solde de budget doit tomber juste. Refuse zéro, négatif (le sens est le `type`),
 * plus de deux décimales et tout ce qui dépasse la colonne.
 */
export function parseAmountToCents(input: string): number | null {
  const text = input.replace(/[\s  ]/g, '').replace(',', '.');
  const match = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return null;
  const cents =
    Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0') || 0);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

/** 123456 → « 1 234,56 € » (espaces insécables : le montant ne se coupe pas en fin de ligne). */
export function formatCents(cents: number, sign?: '+' | '−'): string {
  const prefix = cents < 0 ? '−' : (sign ?? '');
  const amount = new Intl.NumberFormat(getIntlLocale(), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(Math.abs(cents) / 100);
  return `${prefix}${amount}`;
}

export type BudgetPeriod = 'month' | 'previous' | 'year' | 'all';

export const PERIOD_OPTIONS: readonly { value: BudgetPeriod; label: string }[] =
  [
    { value: 'month', label: 'Ce mois-ci' },
    { value: 'previous', label: 'Mois dernier' },
    { value: 'year', label: 'Cette année' },
    { value: 'all', label: 'Tout' },
  ];

export const KIND_OPTIONS: readonly {
  value: BudgetKind | 'all';
  label: string;
}[] = [
  { value: 'all', label: 'Tout' },
  { value: 'income', label: 'Revenus' },
  { value: 'expense', label: 'Dépenses' },
];

/**
 * Préfixe de date de la période : `AAAA-MM` pour un mois, `AAAA` pour l'année en cours, `null`
 * pour « tout ». `today` = `AAAA-MM-JJ`.
 */
export function monthKey(period: BudgetPeriod, today: string): string | null {
  if (period === 'all') return null;
  if (period === 'year') return today.slice(0, 4);
  const [year, month] = today.split('-').map(Number);
  if (period === 'month') return today.slice(0, 7);
  const previous = month === 1 ? [year - 1, 12] : [year, month - 1];
  return `${previous[0]}-${String(previous[1]).padStart(2, '0')}`;
}

export function inMonth(entry: BudgetEntry, key: string | null): boolean {
  return key === null || entry.dateISO.startsWith(key);
}

export type BudgetSummary = {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
};

export function summarize(entries: readonly BudgetEntry[]): BudgetSummary {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const entry of entries) {
    if (entry.kind === 'income') incomeCents += entry.amountCents;
    else expenseCents += entry.amountCents;
  }
  return {
    incomeCents,
    expenseCents,
    balanceCents: incomeCents - expenseCents,
  };
}

/** Plus récent d'abord ; l'identifiant départage deux opérations du même jour de façon stable. */
export function compareEntries(a: BudgetEntry, b: BudgetEntry): number {
  return b.dateISO.localeCompare(a.dateISO) || a.id.localeCompare(b.id);
}

/**
 * Validation d'une ligne lue sur l'appareil ou reçue de Supabase : une ligne inexploitable est
 * écartée plutôt que de fausser un total.
 */
export function toBudgetEntry(payload: unknown): BudgetEntry | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const p = payload as Record<string, unknown>;
  if (
    typeof p.id !== 'string' ||
    typeof p.label !== 'string' ||
    typeof p.category !== 'string' ||
    typeof p.dateISO !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(p.dateISO) ||
    (p.kind !== 'income' && p.kind !== 'expense') ||
    typeof p.amountCents !== 'number' ||
    !Number.isInteger(p.amountCents) ||
    p.amountCents < 0
  )
    return null;
  return {
    id: p.id,
    label: p.label,
    category: p.category,
    dateISO: p.dateISO,
    kind: p.kind,
    amountCents: p.amountCents,
  };
}

export const TREND_MONTHS = 12;

/** `AAAA-MM` du dernier mois de l'évolution : celui de la période, ou de la dernière opération. */
export function trendEndMonth(
  period: BudgetPeriod,
  today: string,
  entries: readonly BudgetEntry[],
): string {
  if (period === 'previous') return monthKey('previous', today) as string;
  if (period === 'all' && entries.length > 0) {
    const latest = entries.reduce(
      (max, entry) => (entry.dateISO > max ? entry.dateISO : max),
      entries[0].dateISO,
    );
    return latest.slice(0, 7);
  }
  return today.slice(0, 7);
}

export type MonthTotal = {
  /** `AAAA-MM` */
  key: string;
  incomeCents: number;
  expenseCents: number;
};

/** Recettes et dépenses des 12 mois qui finissent à `endMonth` (`AAAA-MM`), mois vides compris. */
export function monthlyTotals(
  entries: readonly BudgetEntry[],
  endMonth: string,
): MonthTotal[] {
  const [endYear, endMonthNumber] = endMonth.split('-').map(Number);
  const months: MonthTotal[] = Array.from({ length: TREND_MONTHS }, (_, i) => {
    const index = endYear * 12 + (endMonthNumber - 1) - (TREND_MONTHS - 1 - i);
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    return {
      key: `${year}-${String(month).padStart(2, '0')}`,
      incomeCents: 0,
      expenseCents: 0,
    };
  });
  const byKey = new Map(months.map((month) => [month.key, month]));
  for (const entry of entries) {
    const month = byKey.get(entry.dateISO.slice(0, 7));
    if (!month) continue;
    if (entry.kind === 'income') month.incomeCents += entry.amountCents;
    else month.expenseCents += entry.amountCents;
  }
  return months;
}

export type CategoryTotal = { label: string; cents: number };

/**
 * Montants par catégorie pour un type d'opération, du plus gros au plus petit. Avec `limit`, les
 * suivantes sont regroupées sous « Autres » (graphique) ; sans, toutes sont gardées (export).
 */
export function categoryTotals(
  entries: readonly BudgetEntry[],
  kind: BudgetKind,
  limit?: number,
): { rows: CategoryTotal[]; totalCents: number } {
  const sums = new Map<string, number>();
  for (const entry of entries) {
    if (entry.kind !== kind) continue;
    sums.set(
      entry.category,
      (sums.get(entry.category) ?? 0) + entry.amountCents,
    );
  }
  const sorted = [...sums.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const totalCents = sorted.reduce((sum, [, cents]) => sum + cents, 0);
  const rows = sorted.map(([label, cents]) => ({ label, cents }));
  if (!limit || rows.length <= limit) return { rows, totalCents };
  const rest = rows.slice(limit).reduce((sum, row) => sum + row.cents, 0);
  return {
    rows: [...rows.slice(0, limit), { label: 'Autres', cents: rest }],
    totalCents,
  };
}
