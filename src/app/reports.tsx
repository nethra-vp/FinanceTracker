import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatINR, outstandingFor, totalsFor, useFinance, type TransactionType } from '@/context/finance-store';

const transactionNames: Record<TransactionType, string> = {
  lent: 'Money lent',
  borrowed: 'Money borrowed',
  repaymentReceived: 'Repayment received',
  repaymentMade: 'Repayment made',
};

export default function ReportsScreen() {
  const { people, transactions } = useFinance();
  const insets = useSafeAreaInsets();
  const totals = totalsFor(transactions);
  const balances = people.map((person) => outstandingFor(transactions, person.id));
  const receivable = balances.reduce((sum, balance) => sum + Math.max(0, balance.netBalancePaise), 0);
  const payable = balances.reduce((sum, balance) => sum + Math.max(0, -balance.netBalancePaise), 0);
  const activity = [...transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const topPadding = Platform.OS === 'web' ? 36 : Math.max(36, insets.top + 18);

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: topPadding, paddingBottom: 120 + insets.bottom }]}>
          <View>
            <Text style={styles.eyebrow}>REPORTS</Text>
            <Text style={styles.title}>Shared money</Text>
            <Text style={styles.subtitle}>Transaction totals and outstanding balances across your people.</Text>
          </View>

          <Text style={styles.section}>Transaction totals</Text>
          <View style={styles.grid}>
            <Summary label="Total money lent" amount={totals.lent} color="#34D399" />
            <Summary label="Total money borrowed" amount={totals.borrowed} color="#F87171" />
            <Summary label="Repayments received" amount={totals.repaymentReceived} color="#38BDF8" />
            <Summary label="Repayments made" amount={totals.repaymentMade} color="#A78BFA" />
          </View>

          <Text style={styles.section}>Outstanding balances</Text>
          <View style={styles.card}>
            <SummaryRow label="To receive" detail="Net amount others owe you" amount={receivable} color="#34D399" />
            <View style={styles.divider} />
            <SummaryRow label="To pay" detail="Net amount you owe others" amount={payable} color="#F87171" />
          </View>

          <Text style={styles.section}>Transaction history ({activity.length})</Text>
          <View style={styles.card}>
            {activity.length === 0 ? (
              <Text style={styles.empty}>No shared-money transactions yet.</Text>
            ) : activity.map((item, index) => {
              const person = people.find((candidate) => candidate.id === item.personId);
              return (
                <View key={item.id}>
                  <View style={styles.activity}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{person?.name ?? 'Deleted person'}</Text>
                      <Text style={styles.meta}>
                        {transactionNames[item.type]} · {new Date(item.createdAt).toLocaleDateString('en-IN')}
                      </Text>
                      {item.description ? <Text style={styles.meta}>{item.description}</Text> : null}
                    </View>
                    <Text style={styles.amount}>{formatINR(item.amountPaise)}</Text>
                  </View>
                  {index < activity.length - 1 ? <View style={styles.divider} /> : null}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Summary({ label, amount, color }: { label: string; amount: number; color: string }) {
  return (
    <View style={styles.summary}>
      <Text style={styles.meta}>{label}</Text>
      <Text style={[styles.summaryAmount, { color }]}>{formatINR(amount)}</Text>
    </View>
  );
}

function SummaryRow({ label, detail, amount, color }: { label: string; detail: string; amount: number; color: string }) {
  return (
    <View style={styles.summaryRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{label}</Text>
        <Text style={styles.meta}>{detail}</Text>
      </View>
      <Text style={[styles.summaryAmount, { color }]}>{formatINR(amount)}</Text>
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
  summaryAmount: { fontSize: 18, fontWeight: '700', marginTop: 6, fontVariant: ['tabular-nums'] },
  card: { backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155', borderRadius: 15, overflow: 'hidden' },
  summaryRow: { minHeight: 72, padding: 16, flexDirection: 'row', alignItems: 'center' },
  activity: { minHeight: 70, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 11 },
  name: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  meta: { color: '#94A3B8', fontSize: 11, marginTop: 4 },
  amount: { color: '#F8FAFC', fontWeight: '700', fontVariant: ['tabular-nums'] },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#334155', marginLeft: 16 },
  empty: { color: '#94A3B8', padding: 20, textAlign: 'center' },
});
