import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { buildMonthlyExpenseReport } from '@/context/expense-report';
import { useFinance } from '@/context/finance-store';

const monthNames = Array.from({ length: 12 }, (_, month) =>
  new Date(2026, month, 1).toLocaleDateString('en-IN', { month: 'long' }),
);
const shortMonthNames = Array.from({ length: 12 }, (_, month) =>
  new Date(2026, month, 1).toLocaleDateString('en-IN', { month: 'short' }),
);
const categories = [
  { key: 'groceries', label: 'Groceries', color: '#A78BFA' },
  { key: 'shopping', label: 'Shopping', color: '#38BDF8' },
] as const;

export default function ReportsScreen() {
  const { expenses } = useFinance();
  const insets = useSafeAreaInsets();
  const currentDate = new Date();
  const [startYear, setStartYear] = useState(currentDate.getFullYear());
  const [startMonth, setStartMonth] = useState(currentDate.getMonth());
  const [endYear, setEndYear] = useState(currentDate.getFullYear());
  const [endMonth, setEndMonth] = useState(currentDate.getMonth());
  const report = buildMonthlyExpenseReport(expenses, startYear, startMonth, endYear, endMonth);
  const years = Array.from(new Set([
    ...Array.from({ length: 26 }, (_, index) => currentDate.getFullYear() - 20 + index),
    ...expenses.map((expense) => Number(expense.date.slice(0, 4))).filter(Number.isInteger),
    startYear,
    endYear,
  ])).sort((a, b) => a - b);
  const topPadding = Platform.OS === 'web' ? 36 : Math.max(36, insets.top + 18);

  function applyPreset(preset: 'thisMonth' | 'lastMonth' | 'last3Months' | 'thisYear') {
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), 1);
    let start = end;
    if (preset === 'lastMonth') {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end.setTime(start.getTime());
    } else if (preset === 'last3Months') {
      start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
    } else if (preset === 'thisYear') {
      start = new Date(today.getFullYear(), 0, 1);
      end.setMonth(11);
    }
    setStartYear(start.getFullYear());
    setStartMonth(start.getMonth());
    setEndYear(end.getFullYear());
    setEndMonth(end.getMonth());
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: 120 + insets.bottom }]}>
          <View>
            <Text style={styles.eyebrow}>REPORTS</Text>
            <Text style={styles.title}>Monthly expense analysis</Text>
            <Text style={styles.subtitle}>See how your Groceries and Shopping expenses change over time.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.filterHeading}>QUICK PERIODS</Text>
            <View style={styles.presetRow}>
              <Preset label="This Month" onPress={() => applyPreset('thisMonth')} />
              <Preset label="Last Month" onPress={() => applyPreset('lastMonth')} />
              <Preset label="Last 3 Months" onPress={() => applyPreset('last3Months')} />
              <Preset label="This Year" onPress={() => applyPreset('thisYear')} />
            </View>
            <View style={styles.periodRow}>
              <MonthYearPicker
                label="START"
                year={startYear}
                month={startMonth}
                years={years}
                onChange={(year, month) => { setStartYear(year); setStartMonth(month); }}
              />
              <MonthYearPicker
                label="END"
                year={endYear}
                month={endMonth}
                years={years}
                onChange={(year, month) => { setEndYear(year); setEndMonth(month); }}
              />
            </View>
            {!report.validRange ? <Text style={styles.error}>End month must be the same as or later than the start month.</Text> : null}
          </View>

          <Text style={styles.section}>
            {report.validRange
              ? `${monthNames[startMonth]} ${startYear} – ${monthNames[endMonth]} ${endYear}`
              : 'Selected period'}
          </Text>
          <View style={styles.grid}>
            <Summary label="Groceries" amount={report.groceries} color="#A78BFA" />
            <Summary label="Shopping" amount={report.shopping} color="#38BDF8" />
            <Summary label="Total expenditure" amount={report.total} color="#34D399" wide />
          </View>

          <Text style={styles.section}>Category comparison</Text>
          <View style={styles.card}>
            {report.validRange ? categories.map((category) => {
              const amount = report[category.key];
              const maximum = Math.max(report.groceries, report.shopping);
              return (
                <View key={category.key} style={styles.categoryBarRow}>
                  <View style={styles.categoryBarHeading}>
                    <Text style={styles.name}>{category.label}</Text>
                    <Text style={styles.amount}>{formatExpenseINR(amount)}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.categoryBar, { width: maximum ? `${(amount / maximum) * 100}%` : '0%', backgroundColor: category.color }]} />
                  </View>
                </View>
              );
            }) : <Text style={styles.empty}>Choose a valid date range to view the chart.</Text>}
          </View>

          <Text style={styles.section}>Monthly expenditure</Text>
          <View style={styles.card}>
            {report.validRange ? <>
              {report.months.length ? <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={styles.monthChart}>
                  {report.months.map((month) => {
                    const maxAmount = Math.max(1, ...report.months.map((item) => item.total));
                    const heightFor = (amount: number) => amount ? Math.max(3, (amount / maxAmount) * 120) : 0;
                    return (
                      <View key={`${month.year}-${month.month}`} style={styles.monthChartItem}>
                        <Text style={styles.chartTotal}>{formatExpenseINR(month.total)}</Text>
                        <View style={styles.monthBars}>
                          <View style={[styles.monthBar, { height: heightFor(month.groceries), backgroundColor: '#A78BFA' }]} />
                          <View style={[styles.monthBar, { height: heightFor(month.shopping), backgroundColor: '#38BDF8' }]} />
                        </View>
                        <Text style={styles.monthLabel}>{shortMonthNames[month.month]} {String(month.year).slice(-2)}</Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView> : <Text style={styles.empty}>No months in this period.</Text>}
              <View style={styles.legend}>
                {categories.map((category) => <View key={category.key} style={styles.legendItem}><View style={[styles.legendSwatch, { backgroundColor: category.color }]} /><Text style={styles.meta}>{category.label}</Text></View>)}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator>
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableCell, styles.tableMonth]}>Month</Text>
                    <Text style={styles.tableCell}>Groceries</Text>
                    <Text style={styles.tableCell}>Shopping</Text>
                    <Text style={styles.tableCell}>Total</Text>
                  </View>
                  {report.months.map((month) => (
                    <View key={`${month.year}-${month.month}-row`} style={styles.tableRow}>
                      <Text style={[styles.tableCell, styles.tableMonth]}>{monthNames[month.month]} {month.year}</Text>
                      <Text style={styles.tableCell}>{formatExpenseINR(month.groceries)}</Text>
                      <Text style={styles.tableCell}>{formatExpenseINR(month.shopping)}</Text>
                      <Text style={styles.tableCell}>{formatExpenseINR(month.total)}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </> : <Text style={styles.empty}>Choose a valid date range to view the monthly breakdown.</Text>}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function formatExpenseINR(amount: number) {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function Preset({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.preset}><Text style={styles.presetText}>{label}</Text></Pressable>;
}

function MonthYearPicker({
  label,
  year,
  month,
  years,
  onChange,
}: {
  label: string;
  year: number;
  month: number;
  years: number[];
  onChange: (year: number, month: number) => void;
}) {
  const [open, setOpen] = useState<'month' | 'year' | null>(null);
  return (
    <View style={styles.picker}>
      <Text style={styles.filterHeading}>{label} MONTH</Text>
      <View style={styles.pickerButtons}>
        <Pressable onPress={() => setOpen(open === 'month' ? null : 'month')} style={styles.pickerButton}>
          <Text style={styles.pickerText}>{monthNames[month]} ⌄</Text>
        </Pressable>
        <Pressable onPress={() => setOpen(open === 'year' ? null : 'year')} style={styles.pickerButton}>
          <Text style={styles.pickerText}>{year} ⌄</Text>
        </Pressable>
      </View>
      {open === 'month' ? <View style={styles.optionGrid}>
        {monthNames.map((name, index) => <Pressable key={name} onPress={() => { onChange(year, index); setOpen(null); }} style={[styles.option, index === month && styles.optionSelected]}><Text style={[styles.optionText, index === month && styles.optionTextSelected]}>{name}</Text></Pressable>)}
      </View> : null}
      {open === 'year' ? <View style={styles.optionGrid}>
        {years.map((optionYear) => <Pressable key={optionYear} onPress={() => { onChange(optionYear, month); setOpen(null); }} style={[styles.option, optionYear === year && styles.optionSelected]}><Text style={[styles.optionText, optionYear === year && styles.optionTextSelected]}>{optionYear}</Text></Pressable>)}
      </View> : null}
    </View>
  );
}

function Summary({ label, amount, color, wide = false }: { label: string; amount: number; color: string; wide?: boolean }) {
  return (
    <View style={[styles.summary, wide && styles.summaryWide]}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={[styles.summaryAmount, { color }]}>{formatExpenseINR(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B1120' },
  safe: { flex: 1 },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 20, gap: 18 },
  eyebrow: { color: '#64748B', fontSize: 11, fontWeight: '700', letterSpacing: 1.4 },
  title: { color: '#F8FAFC', fontSize: 31, fontWeight: '700', marginTop: 5 },
  subtitle: { color: '#94A3B8', fontSize: 12, marginTop: 6 },
  section: { color: '#F8FAFC', fontSize: 17, fontWeight: '700', marginTop: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  summary: { minWidth: 145, flexGrow: 1, flexBasis: '45%', backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155', borderRadius: 14, padding: 14 },
  summaryWide: { flexBasis: '100%' },
  summaryAmount: { fontSize: 18, fontWeight: '700', marginTop: 6, fontVariant: ['tabular-nums'] },
  card: { backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155', borderRadius: 15, padding: 16, gap: 12 },
  filterHeading: { color: '#94A3B8', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { borderRadius: 9, borderWidth: 1, borderColor: '#475569', backgroundColor: '#0F172A', paddingHorizontal: 10, paddingVertical: 8 },
  presetText: { color: '#CBD5E1', fontSize: 11, fontWeight: '700' },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  picker: { minWidth: 180, flex: 1, gap: 8 },
  pickerButtons: { flexDirection: 'row', gap: 8 },
  pickerButton: { backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#475569', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 10, flex: 1 },
  pickerText: { color: '#F8FAFC', fontSize: 12, fontWeight: '700' },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#475569', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 7 },
  optionSelected: { backgroundColor: '#38BDF820', borderColor: '#38BDF8' },
  optionText: { color: '#CBD5E1', fontSize: 11 },
  optionTextSelected: { color: '#7DD3FC', fontWeight: '700' },
  error: { color: '#F87171', fontSize: 12 },
  categoryBarRow: { gap: 8 },
  categoryBarHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barTrack: { height: 12, backgroundColor: '#0F172A', borderRadius: 6, overflow: 'hidden' },
  categoryBar: { height: '100%', borderRadius: 6 },
  monthChart: { height: 180, flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingVertical: 8 },
  monthChartItem: { width: 68, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  chartTotal: { color: '#CBD5E1', fontSize: 9, marginBottom: 5 },
  monthBars: { height: 125, flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  monthBar: { width: 17, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  monthLabel: { color: '#94A3B8', fontSize: 10, marginTop: 6 },
  legend: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 9, height: 9, borderRadius: 3 },
  table: { minWidth: 540 },
  tableHeader: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#475569' },
  tableRow: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#334155' },
  tableCell: { flex: 1, minWidth: 0, color: '#CBD5E1', fontSize: 10, textAlign: 'right', fontWeight: '600' },
  tableMonth: { flex: 1.4, textAlign: 'left', color: '#F8FAFC' },
  name: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  meta: { color: '#94A3B8', fontSize: 11, marginTop: 4 },
  amount: { color: '#F8FAFC', fontWeight: '700', fontVariant: ['tabular-nums'] },
  empty: { color: '#94A3B8', padding: 20, textAlign: 'center' },
});
