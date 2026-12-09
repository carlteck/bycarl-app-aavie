import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterChips } from './filter-chips';
import { ThemedText } from './themed-text';

import { CardShadow, Spacing } from '@/constants/theme';
import { useLocale } from '@/context/locale-context';
import { useTheme } from '@/hooks/use-theme';
import {
  categoryTotals,
  formatCents,
  type BudgetEntry,
  type BudgetKind,
  type MonthTotal,
} from '@/lib/budget';

/**
 * Mêmes couleurs que les graphiques du site (`chart-income` / `chart-expense`, paire validée pour
 * le daltonisme). Elles ne sont jamais le seul accès aux chiffres : chaque mois et chaque catégorie
 * a sa valeur écrite, et un libellé complet pour les lecteurs d'écran.
 */
const INCOME_COLOR = '#0F9D86';
const EXPENSE_COLOR = '#E81E4E';
const CHART_HEIGHT = 132;
const MAX_CATEGORIES = 6;

const KIND_OPTIONS: readonly { value: BudgetKind; label: string }[] = [
  { value: 'expense', label: 'Dépenses' },
  { value: 'income', label: 'Recettes' },
];

export function BudgetCharts({
  months,
  periodEntries,
  periodLabel,
  monthLabel,
}: {
  months: readonly MonthTotal[];
  periodEntries: readonly BudgetEntry[];
  periodLabel: string;
  /** `AAAA-MM` → « décembre 2026 » (long) ou « déc. » (court). */
  monthLabel: (key: string, style: 'long' | 'short') => string;
}) {
  const theme = useTheme();
  const { translateText } = useLocale();
  // Dernier mois sélectionné par défaut : son détail est visible sans avoir à toucher le graphique.
  const [selected, setSelected] = useState(months.length - 1);
  const [kind, setKind] = useState<BudgetKind>('expense');

  const max = Math.max(
    1,
    ...months.map((m) => Math.max(m.incomeCents, m.expenseCents)),
  );
  const hasTrend = months.some((m) => m.incomeCents > 0 || m.expenseCents > 0);
  const active = months[Math.min(selected, months.length - 1)];
  const categories = useMemo(
    () => categoryTotals(periodEntries, kind, MAX_CATEGORIES),
    [periodEntries, kind],
  );
  const cardStyle = [
    styles.card,
    CardShadow,
    { backgroundColor: theme.background, borderColor: theme.cardBorder },
  ];

  return (
    <View style={styles.stack}>
      <View style={cardStyle}>
        <ThemedText type="sectionTitle">
          Recettes et dépenses sur 12 mois
        </ThemedText>
        <View
          style={styles.legend}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          <Legend color={INCOME_COLOR} label="Recettes" />
          <Legend color={EXPENSE_COLOR} label="Dépenses" />
        </View>
        {!hasTrend ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Aucune opération sur ces 12 mois.
          </ThemedText>
        ) : (
          <>
            <View style={styles.chart}>
              {months.map((m, i) => {
                const label = monthLabel(m.key, 'long');
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => setSelected(i)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: i === selected }}
                    accessibilityLabel={`${label}. ${translateText('Recettes')} ${formatCents(m.incomeCents)}. ${translateText('Dépenses')} ${formatCents(m.expenseCents)}.`}
                    style={[
                      styles.column,
                      i === selected && {
                        backgroundColor: theme.backgroundElement,
                      },
                    ]}
                  >
                    <View style={styles.bars}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: (m.incomeCents / max) * CHART_HEIGHT,
                            backgroundColor: INCOME_COLOR,
                          },
                        ]}
                      />
                      <View
                        style={[
                          styles.bar,
                          {
                            height: (m.expenseCents / max) * CHART_HEIGHT,
                            backgroundColor: EXPENSE_COLOR,
                          },
                        ]}
                      />
                    </View>
                    <ThemedText
                      type="caption"
                      themeColor="textSecondary"
                      numberOfLines={1}
                      style={styles.monthLabel}
                    >
                      {i % 2 === (months.length - 1) % 2
                        ? monthLabel(m.key, 'short')
                        : ' '}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
            <View
              style={[styles.detail, { borderColor: theme.cardBorder }]}
              accessibilityLiveRegion="polite"
            >
              <ThemedText type="label">
                {monthLabel(active.key, 'long')}
              </ThemedText>
              <DetailLine
                color={INCOME_COLOR}
                label="Recettes"
                cents={active.incomeCents}
              />
              <DetailLine
                color={EXPENSE_COLOR}
                label="Dépenses"
                cents={active.expenseCents}
              />
              <DetailLine
                label="Solde"
                cents={active.incomeCents - active.expenseCents}
              />
            </View>
          </>
        )}
      </View>

      <View style={cardStyle}>
        <ThemedText type="sectionTitle">
          {kind === 'expense'
            ? 'Dépenses par catégorie'
            : 'Recettes par catégorie'}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          {periodLabel}
        </ThemedText>
        <FilterChips
          options={KIND_OPTIONS}
          value={kind}
          onChange={setKind}
          label="Type d’opération affiché"
        />
        {categories.rows.length === 0 ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {kind === 'expense'
              ? 'Aucune dépense sur cette période.'
              : 'Aucune recette sur cette période.'}
          </ThemedText>
        ) : (
          categories.rows.map((row) => {
            const share =
              categories.totalCents > 0
                ? Math.round((row.cents / categories.totalCents) * 100)
                : 0;
            const label =
              row.label === 'Autres' ? translateText('Autres') : row.label;
            return (
              <View
                key={row.label}
                accessible
                accessibilityLabel={`${label}, ${formatCents(row.cents)}, ${share} %`}
                style={styles.category}
              >
                <View style={styles.categoryText}>
                  <ThemedText
                    type="caption"
                    numberOfLines={1}
                    style={styles.flex}
                  >
                    {label}
                  </ThemedText>
                  <ThemedText type="caption" style={styles.amount}>
                    {`${formatCents(row.cents)} · ${share} %`}
                  </ThemedText>
                </View>
                <View
                  style={[
                    styles.track,
                    { backgroundColor: theme.backgroundElement },
                  ]}
                >
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.max(2, (row.cents / categories.rows[0].cents) * 100)}%`,
                        backgroundColor:
                          kind === 'expense' ? EXPENSE_COLOR : INCOME_COLOR,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <ThemedText type="caption">{label}</ThemedText>
    </View>
  );
}

function DetailLine({
  color,
  label,
  cents,
}: {
  color?: string;
  label: string;
  cents: number;
}) {
  return (
    <View style={styles.detailLine}>
      <View style={styles.legendItem}>
        {color ? (
          <View style={[styles.swatch, { backgroundColor: color }]} />
        ) : null}
        <ThemedText type="caption">{label}</ThemedText>
      </View>
      <ThemedText type="caption" style={styles.amount}>
        {formatCents(cents)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.three },
  card: {
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: 24,
    borderWidth: 1,
  },
  legend: { flexDirection: 'row', gap: Spacing.three },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  swatch: { width: 10, height: 10, borderRadius: 2 },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: Spacing.two,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 8,
    paddingTop: Spacing.one,
  },
  bars: {
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  bar: { width: 7, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  monthLabel: { fontSize: 10, marginTop: Spacing.half },
  detail: { gap: Spacing.half, borderTopWidth: 1, paddingTop: Spacing.two },
  detailLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  category: { gap: Spacing.half },
  categoryText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  flex: { flex: 1 },
  amount: { fontVariant: ['tabular-nums'] },
  track: { height: 14, borderRadius: 7, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7 },
});
