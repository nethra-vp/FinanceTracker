import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const summaries = [
  ['Shopping', '12,480', '◇', '#38BDF8'], ['Groceries', '8,240', '□', '#A78BFA'],
  ['Money lent', '18,500', '↗', '#34D399'], ['Money borrowed', '7,800', '↙', '#F87171'],
] as const;
const transactions = [
  ['Urban Company', 'Home services · Today, 10:42 AM', '- ₹1,249', '⌂', '#38BDF8'],
  ['Priya Sharma', 'Money received · Yesterday, 6:15 PM', '+ ₹3,500', '↙', '#34D399'],
  ['Nature’s Basket', 'Groceries · Yesterday, 11:30 AM', '- ₹2,185', '□', '#A78BFA'],
  ['Aman Verma', 'Money lent · Mon, 4:20 PM', '- ₹5,000', '↗', '#FBBF24'],
] as const;

function SummaryCard({ item }: { item: typeof summaries[number] }) {
  return <View style={styles.summaryCard}>
    <View style={[styles.summaryIcon, { backgroundColor: `${item[3]}20`, borderColor: `${item[3]}55` }]}><Text style={[styles.iconText, { color: item[3] }]}>{item[2]}</Text></View>
    <Text style={styles.muted}>{item[0]}</Text><Text style={styles.summaryAmount}>₹{item[1]}</Text>
  </View>;
}

export function FinanceDashboard() {
  const insets = useSafeAreaInsets();
  return <View style={styles.screen}><SafeAreaView style={styles.safe} edges={['left', 'right']}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingTop: Platform.OS === 'web' ? 36 : Math.max(36, insets.top + 18), paddingBottom: 120 + insets.bottom }]}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>WELCOME BACK</Text><Text style={styles.title}>My Finances</Text></View><View style={styles.avatar}><Text style={styles.avatarText}>PS</Text></View></View>
      <View style={styles.balanceCard}><View style={styles.between}><Text style={styles.muted}>This month’s outflow</Text><View style={styles.month}><Text style={styles.monthText}>November⌄</Text></View></View><Text style={styles.balance}>₹20,720</Text><View style={styles.track}><View style={styles.progress} /></View><Text style={styles.budget}>69% of ₹30,000 budget</Text></View>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Spending overview</Text><Text style={styles.action}>View all</Text></View>
      <View style={styles.summaryGrid}>{summaries.map((item) => <SummaryCard key={item[0]} item={item} />)}</View>
      <Text style={styles.sectionTitle}>Outstanding</Text>
      <View style={styles.card}>
        <Outstanding direction="↓" label="To receive" detail="From 3 people" amount="₹18,500" badge="Receivable" green />
        <View style={styles.divider} />
        <Outstanding direction="↑" label="To pay" detail="To 2 people" amount="₹7,800" badge="Payable" />
      </View>
      <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Recent transactions</Text><Text style={styles.action}>See all</Text></View>
      <View style={styles.card}>{transactions.map((item, index) => <View key={item[0]}><View style={styles.transaction}><View style={[styles.transactionIcon, { backgroundColor: `${item[4]}20` }]}><Text style={[styles.iconText, { color: item[4] }]}>{item[3]}</Text></View><View style={styles.transactionCopy}><Text style={styles.transactionName}>{item[0]}</Text><Text style={styles.transactionMeta}>{item[1]}</Text></View><Text style={[styles.transactionAmount, { color: item[2].startsWith('+') ? '#34D399' : '#F8FAFC' }]}>{item[2]}</Text></View>{index < transactions.length - 1 && <View style={styles.divider} />}</View>)}</View>
    </ScrollView>
  </SafeAreaView></View>;
}

function Outstanding({ direction, label, detail, amount, badge, green = false }: { direction: string; label: string; detail: string; amount: string; badge: string; green?: boolean }) {
  const color = green ? '#34D399' : '#F87171';
  return <View style={styles.outstanding}><View style={[styles.statusIcon, { backgroundColor: `${color}20` }]}><Text style={styles.statusArrow}>{direction}</Text></View><View style={styles.outstandingCopy}><Text style={styles.transactionName}>{label}</Text><Text style={styles.transactionMeta}>{detail}</Text></View><View style={styles.amountBox}><Text style={[styles.outstandingAmount, { color }]}>{amount}</Text><View style={[styles.pill, { backgroundColor: `${color}20` }]}><Text style={[styles.pillText, { color }]}>{badge}</Text></View></View></View>;
}

const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0B1120'},safe:{flex:1},content:{width:'100%',maxWidth:820,alignSelf:'center',paddingHorizontal:20,gap:20},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},eyebrow:{color:'#64748B',fontSize:11,fontWeight:'700',letterSpacing:1.4},title:{color:'#F8FAFC',fontSize:31,fontWeight:'700',letterSpacing:-.8,marginTop:5},avatar:{height:43,width:43,borderRadius:22,backgroundColor:'#172A3F',borderWidth:1,borderColor:'#334155',alignItems:'center',justifyContent:'center'},avatarText:{color:'#7DD3FC',fontSize:13,fontWeight:'800'},balanceCard:{backgroundColor:'#17263B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:20},between:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},muted:{color:'#94A3B8',fontSize:12,fontWeight:'600'},month:{backgroundColor:'#0F1B2D',borderWidth:1,borderColor:'#334155',paddingHorizontal:9,paddingVertical:5,borderRadius:9},monthText:{color:'#CBD5E1',fontSize:11,fontWeight:'600'},balance:{color:'#F8FAFC',fontSize:33,fontWeight:'700',letterSpacing:-1.1,marginTop:14,fontVariant:['tabular-nums']},track:{height:5,borderRadius:99,backgroundColor:'#334155',marginTop:18,overflow:'hidden'},progress:{width:'69%',height:'100%',backgroundColor:'#38BDF8',borderRadius:99},budget:{color:'#94A3B8',fontSize:11,marginTop:8},sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:4},sectionTitle:{color:'#F8FAFC',fontSize:17,fontWeight:'700',letterSpacing:-.2},action:{color:'#38BDF8',fontSize:13,fontWeight:'700'},summaryGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},summaryCard:{minWidth:145,flexGrow:1,flexBasis:'45%',backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:14,padding:14},summaryIcon:{width:31,height:31,borderWidth:1,borderRadius:9,alignItems:'center',justifyContent:'center',marginBottom:15},iconText:{fontSize:17,fontWeight:'700'},summaryAmount:{color:'#F8FAFC',fontSize:19,fontWeight:'700',marginTop:5,fontVariant:['tabular-nums']},card:{borderWidth:1,borderColor:'#334155',backgroundColor:'#1E293B',borderRadius:15,overflow:'hidden'},outstanding:{minHeight:86,paddingHorizontal:16,paddingVertical:14,flexDirection:'row',alignItems:'center'},statusIcon:{width:36,height:36,borderRadius:10,alignItems:'center',justifyContent:'center'},statusArrow:{color:'#F8FAFC',fontSize:17,fontWeight:'700'},outstandingCopy:{marginLeft:11,flex:1},transactionName:{color:'#F8FAFC',fontSize:14,fontWeight:'700'},transactionMeta:{color:'#94A3B8',fontSize:11,marginTop:4},amountBox:{alignItems:'flex-end'},outstandingAmount:{fontSize:16,fontWeight:'700',fontVariant:['tabular-nums']},pill:{paddingHorizontal:7,paddingVertical:3,borderRadius:99,marginTop:5},pillText:{fontSize:9,fontWeight:'800',letterSpacing:.3},divider:{height:StyleSheet.hairlineWidth,backgroundColor:'#334155',marginLeft:16},transaction:{minHeight:73,paddingHorizontal:16,flexDirection:'row',alignItems:'center',gap:11},transactionIcon:{width:36,height:36,borderRadius:10,alignItems:'center',justifyContent:'center'},transactionCopy:{flex:1,minWidth:0},transactionAmount:{fontSize:14,fontWeight:'700',fontVariant:['tabular-nums']},
});
