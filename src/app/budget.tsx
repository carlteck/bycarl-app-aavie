import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BudgetCharts } from '@/components/budget-charts';
import { BudgetEntryForm } from '@/components/budget-entry-form';
import { BudgetEntryRow } from '@/components/budget-entry-row';
import { BudgetSummaryCard } from '@/components/budget-summary';
import { FilterChips } from '@/components/filter-chips';
import { OutlineButton } from '@/components/outline-button';
import { PrimaryButton } from '@/components/primary-button';
import { EmptyState, LoadingState } from '@/components/screen-state';
import { StackScreen, useListInsets } from '@/components/stack-screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useLocale } from '@/context/locale-context';
import { useSync } from '@/context/sync-context';
import { useBudget } from '@/hooks/use-budget';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import {
  inMonth,
  KIND_OPTIONS,
  monthKey,
  monthlyTotals,
  PERIOD_OPTIONS,
  summarize,
  trendEndMonth,
  type BudgetKind,
  type BudgetPeriod,
} from '@/lib/budget';
import {
  budgetFileName,
  buildBudgetCsv,
  buildBudgetXlsx,
} from '@/lib/budget-export';
import { buildBudgetPdf } from '@/lib/budget-pdf';
import { shareGeneratedFile } from '@/lib/share-file';
import { todayISO } from '@/lib/reminder-date';

const SYNC_TEXT = {
  waiting: '',
  syncing: 'Synchronisation en cours…',
  synced: 'Synchronisé avec votre compte.',
  pending:
    'Enregistré sur cet appareil, en attente de synchronisation avec votre compte.',
} as const;

type ExportFormat = 'pdf' | 'xlsx' | 'csv';

export default function BudgetScreen() {
  const { entries, isLoaded, save, remove } = useBudget();
  const { status, retry } = useSync();
  const { intlLocale, translateText } = useLocale();
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const insets = useListInsets();
  const [period, setPeriod] = useState<BudgetPeriod>('month');
  const [kind, setKind] = useState<BudgetKind | 'all'>('all');
  const [form, setForm] = useState<'hidden' | 'new' | string>('hidden');

  const today = todayISO();
  const periodKey = monthKey(period, today);
  const inPeriod = useMemo(
    () => entries.filter((entry) => inMonth(entry, periodKey)),
    [entries, periodKey],
  );
  const months = useMemo(
    () => monthlyTotals(entries, trendEndMonth(period, today, entries)),
    [entries, period, today],
  );
  const monthLabel = (key: string, style: 'long' | 'short') => {
    const [year, month] = key.split('-').map(Number);
    const label = new Intl.DateTimeFormat(intlLocale, {
      month: style,
      ...(style === 'long' ? { year: 'numeric' } : {}),
    }).format(new Date(year, month - 1, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  };
  const summary = useMemo(() => summarize(inPeriod), [inPeriod]);
  const visible = useMemo(
    () =>
      kind === 'all'
        ? inPeriod
        : inPeriod.filter((entry) => entry.kind === kind),
    [inPeriod, kind],
  );

  const editing =
    form !== 'hidden' && form !== 'new'
      ? entries.find((entry) => entry.id === form)
      : undefined;

  const { refreshing, onRefresh } = usePullToRefresh(retry);

  const confirmDelete = () => {
    if (!editing) return;
    const removeIt = () => {
      remove(editing.id)
        .then(() => setForm('hidden'))
        .catch(() =>
          Alert.alert(
            'Suppression impossible',
            'L’opération n’a pas été supprimée sur cet appareil. Réessayez.',
          ),
        );
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`Supprimer « ${editing.label} » ?`)) removeIt();
      return;
    }
    Alert.alert(
      'Supprimer cette opération ?',
      `« ${editing.label} » sera retirée de votre budget.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: removeIt },
      ],
    );
  };

  if (form !== 'hidden' && (form === 'new' || editing)) {
    return (
      <StackScreen
        title={editing ? 'Modifier l’opération' : 'Nouvelle opération'}
        backLabel="Budget"
      >
        <ScrollView
          contentContainerStyle={insets}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          <BudgetEntryForm
            key={editing?.id ?? 'new'}
            initialValue={editing}
            onSubmit={async (input) => {
              await save(input, editing?.id);
              setForm('hidden');
            }}
            onCancel={() => setForm('hidden')}
            onDelete={editing ? confirmDelete : undefined}
          />
        </ScrollView>
      </StackScreen>
    );
  }

  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.value === period)?.label ?? '';

  const runExport = async (format: ExportFormat) => {
    if (exporting) return;
    setExporting(format);
    try {
      const input = {
        entries: inPeriod,
        months,
        periodLabel: translateText(periodLabel),
        monthLabel: (key: string) => monthLabel(key, 'long'),
        monthShortLabel: (key: string) => monthLabel(key, 'short'),
        translate: translateText,
      };
      if (format === 'pdf')
        await shareGeneratedFile(
          budgetFileName(periodKey, 'pdf'),
          'application/pdf',
          buildBudgetPdf(input),
        );
      else if (format === 'csv')
        await shareGeneratedFile(
          budgetFileName(periodKey, 'csv'),
          'text/csv',
          buildBudgetCsv(input),
        );
      else
        await shareGeneratedFile(
          budgetFileName(periodKey, 'xlsx'),
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          buildBudgetXlsx(input),
        );
    } catch {
      Alert.alert(
        translateText('Export impossible'),
        translateText(
          'Le fichier n’a pas pu être préparé sur cet appareil. Réessayez.',
        ),
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <StackScreen title="Gestion de budget">
      <FlatList
        data={isLoaded ? visible : []}
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => (
          <BudgetEntryRow entry={item} onPress={() => setForm(item.id)} />
        )}
        contentContainerStyle={insets}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <BudgetSummaryCard summary={summary} periodLabel={periodLabel} />
            <PrimaryButton icon="add" onPress={() => setForm('new')}>
              Ajouter une opération
            </PrimaryButton>
            <FilterChips
              options={PERIOD_OPTIONS}
              value={period}
              onChange={setPeriod}
              label="Filtrer par période"
            />
            {isLoaded && entries.length > 0 ? (
              <>
                <BudgetCharts
                  months={months}
                  periodEntries={inPeriod}
                  periodLabel={periodLabel}
                  monthLabel={monthLabel}
                />
                {inPeriod.length > 0 ? (
                  <View style={styles.exports}>
                    <ThemedText type="label">
                      Exporter les opérations de la période
                    </ThemedText>
                    <View style={styles.exportButtons}>
                      <OutlineButton
                        icon="document-outline"
                        onPress={() => void runExport('pdf')}
                      >
                        {exporting === 'pdf' ? 'Préparation…' : 'Bilan PDF'}
                      </OutlineButton>
                      <OutlineButton
                        icon="grid-outline"
                        onPress={() => void runExport('xlsx')}
                      >
                        {exporting === 'xlsx'
                          ? 'Préparation…'
                          : 'Classeur Excel'}
                      </OutlineButton>
                      <OutlineButton
                        icon="document-text-outline"
                        onPress={() => void runExport('csv')}
                      >
                        {exporting === 'csv' ? 'Préparation…' : 'Fichier CSV'}
                      </OutlineButton>
                    </View>
                  </View>
                ) : null}
              </>
            ) : null}
            <FilterChips
              options={KIND_OPTIONS}
              value={kind}
              onChange={setKind}
              label="Filtrer par type d’opération"
            />
            <ThemedText
              type="caption"
              themeColor="textSecondary"
              accessibilityLiveRegion="polite"
            >
              {visible.length} opération{visible.length > 1 ? 's' : ''}
              {SYNC_TEXT[status] ? ` · ${SYNC_TEXT[status]}` : ''}
            </ThemedText>
          </View>
        }
        ListEmptyComponent={
          !isLoaded ? (
            <LoadingState label="Chargement de votre budget…" />
          ) : entries.length === 0 ? (
            <EmptyState
              icon="wallet-outline"
              title="Votre budget est vide"
              message="Notez vos revenus et vos dépenses pour voir ce qu’il vous reste. Aucune donnée bancaire n’est demandée."
              action={{
                label: 'Ajouter ma première opération',
                onPress: () => setForm('new'),
              }}
            />
          ) : (
            <EmptyState
              icon="funnel-outline"
              title="Aucune opération ici"
              message="Aucune opération ne correspond à ces filtres. Changez de période ou de type."
            />
          )
        }
      />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: Spacing.three },
  exports: { gap: Spacing.two },
  exportButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
