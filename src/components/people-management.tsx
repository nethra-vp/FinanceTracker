import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { dateInputValue, financialSummaryFor, formatINR, toPaise, transactionTimestamp, useFinance, type LendingTransaction, type Person, type TransactionType } from '@/context/finance-store';

type ViewMode = 'list' | 'form' | 'transactionForm' | 'profile';

const transactionTypes: { value: TransactionType; label: string }[] = [
  { value: 'lent', label: 'Money Lent' },
  { value: 'borrowed', label: 'Money Borrowed' },
  { value: 'repaymentReceived', label: 'Repayment Received' },
  { value: 'repaymentMade', label: 'Repayment Made' },
];

function Avatar({ person, size = 48 }: { person?: Person; size?: number }) {
  if (person?.photoUri) return <Image source={{ uri: person.photoUri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  const initial = person?.name.trim().charAt(0).toUpperCase() || '+';
  return <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}><Text style={[styles.avatarInitial, { fontSize: size * 0.38 }]}>{initial}</Text></View>;
}

export function PeopleManagement() {
  const insets = useSafeAreaInsets();
  const { people, transactions, addPerson, updatePerson, deletePerson: removePerson, saveTransaction, deleteTransaction } = useFinance();
  const [mode, setMode] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [nameError, setNameError] = useState('');
  const [transactionDraft, setTransactionDraft] = useState<LendingTransaction | undefined>();
  const [transactionType, setTransactionType] = useState<TransactionType>('lent');
  const [transactionAmount, setTransactionAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(dateInputValue());
  const [transactionDescription, setTransactionDescription] = useState('');
  const [transactionError, setTransactionError] = useState('');
  const selected = people.find((person) => person.id === selectedId);
  const selectedTransactions = selected ? transactions.filter((item) => item.personId === selected.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : [];
  const financialSummary = selected ? financialSummaryFor(transactions, selected.id) : null;
  const topPadding = Platform.OS === 'web' ? 36 : Math.max(36, insets.top + 18);
  useFocusEffect(useCallback(() => {
    setSelectedId(null);
    setMode('list');
  }, []));
  function openNewPerson() { setSelectedId(null); setName(''); setPhotoUri(undefined); setNameError(''); setMode('form'); }
  function openEditPerson() { if (!selected) return; setName(selected.name); setPhotoUri(selected.photoUri); setNameError(''); setMode('form'); }
  async function choosePhoto() { const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 }); if (!result.canceled) setPhotoUri(result.assets[0].uri); }
  function savePerson() {
    const cleanName = name.trim(); if (!cleanName) { setNameError('Enter a name to continue.'); return; }
    if (selectedId) { updatePerson({ id: selectedId, name: cleanName, photoUri }); setMode('profile'); return; }
    const newPerson = addPerson({ name: cleanName, photoUri }); setSelectedId(newPerson.id); setMode('profile');
  }
  function openTransactionForm(item?: LendingTransaction) {
    if (!selected) return;
    setTransactionDraft(item ?? { id: '', personId: selected.id, type: 'lent', amountPaise: 0, description: '', createdAt: '' });
    setTransactionType(item?.type ?? 'lent');
    setTransactionAmount(item ? String(item.amountPaise / 100) : '');
    setTransactionDate(dateInputValue(item?.createdAt));
    setTransactionDescription(item?.description ?? '');
    setTransactionError('');
    setMode('transactionForm');
  }
  function savePersonTransaction() {
    if (!selected || !transactionDraft) return;
    const amountPaise = toPaise(transactionAmount);
    if (!amountPaise) {
      setTransactionError('Enter a valid positive amount, such as 100, 100.50, or .50.');
      return;
    }
    const createdAt = transactionTimestamp(transactionDate);
    if (!createdAt) {
      setTransactionError('Enter a valid transaction date in YYYY-MM-DD format.');
      return;
    }
    const result = saveTransaction({
      id: transactionDraft.id || undefined,
      personId: selected.id,
      type: transactionType,
      amountPaise,
      description: transactionDescription.trim(),
      createdAt,
    });
    if (!result.valid) {
      setTransactionError(result.message);
      return;
    }
    setTransactionDraft(undefined);
    setMode('profile');
  }
  function deletePersonTransaction(item: LendingTransaction) {
    const remove = () => {
      const result = deleteTransaction(item.id);
      if (!result.valid) {
        if (Platform.OS === 'web') window.alert(result.message);
        else Alert.alert('Cannot delete transaction', result.message);
      }
    };
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('Delete this transaction? This cannot be undone.')) remove();
      return;
    }
    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: remove },
    ]);
  }
  function deletePerson() { if (!selected) return; const remove = () => { removePerson(selected.id); setSelectedId(null); setMode('list'); }; if (Platform.OS === 'web') { if (typeof window === 'undefined' || window.confirm(`Delete ${selected.name}? Their lending transactions will also be removed.`)) remove(); return; } Alert.alert('Delete person?', `${selected.name} and their lending transactions will be removed.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }]); }
  const pageStyle = [styles.content, { paddingTop: topPadding, paddingBottom: 120 + insets.bottom }];
  if (mode === 'form') return <Page><ScrollView contentContainerStyle={pageStyle} keyboardShouldPersistTaps="handled"><FormHeader title={selectedId ? 'Edit person' : 'Add person'} onBack={() => setMode(selectedId ? 'profile' : 'list')} /><View style={styles.formCard}><Text style={styles.inputLabel}>PROFILE PICTURE <Text style={styles.optional}>(OPTIONAL)</Text></Text><View style={styles.photoRow}><Pressable onPress={choosePhoto} hitSlop={10} accessibilityRole="button" accessibilityLabel={photoUri ? 'Change profile picture' : 'Add profile picture'} style={styles.photoPicker}><Avatar person={photoUri ? { id: 'preview', name, photoUri } : undefined} size={80} /><View style={styles.photoAdd}><Text style={styles.photoAddText}>+</Text></View></Pressable><View style={styles.photoActions}><Text style={styles.photoHint}>Tap + to {photoUri ? 'change' : 'add'} a photo</Text>{photoUri && <Pressable onPress={() => setPhotoUri(undefined)}><Text style={styles.removeText}>Remove photo</Text></Pressable>}</View></View><Text style={styles.inputLabel}>NAME</Text><TextInput autoFocus value={name} onChangeText={(value) => { setName(value); setNameError(''); }} placeholder="e.g. Riya Kapoor" placeholderTextColor="#64748B" style={[styles.input, nameError && styles.inputError]} returnKeyType="done" onSubmitEditing={savePerson} />{nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}</View><View style={styles.formButtons}><Pressable style={styles.cancelButton} onPress={() => setMode(selectedId ? 'profile' : 'list')}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable style={styles.saveButton} onPress={savePerson}><Text style={styles.saveText}>Save person</Text></Pressable></View></ScrollView></Page>;
  if (mode === 'transactionForm' && selected && transactionDraft) {
    return <Page><ScrollView contentContainerStyle={pageStyle} keyboardShouldPersistTaps="handled">
      <FormHeader title={transactionDraft.id ? 'Edit transaction' : 'Add transaction'} onBack={() => { setTransactionDraft(undefined); setMode('profile'); }} />
      <View style={styles.formCard}>
        <Text style={styles.inputLabel}>PERSON</Text>
        <Text style={styles.transactionPerson}>{selected.name}</Text>
        <Text style={styles.inputLabel}>TRANSACTION TYPE</Text>
        <View style={styles.transactionTypeChoices}>{transactionTypes.map((option) => <Pressable key={option.value} onPress={() => { setTransactionType(option.value); setTransactionError(''); }} style={[styles.transactionTypeChoice, transactionType === option.value && styles.transactionTypeChoiceActive]}><Text style={[styles.transactionTypeText, transactionType === option.value && styles.transactionTypeTextActive]}>{option.label}</Text></Pressable>)}</View>
        <Text style={styles.inputLabel}>AMOUNT (INR)</Text>
        <TextInput value={transactionAmount} onChangeText={(value) => { setTransactionAmount(value); setTransactionError(''); }} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#64748B" style={styles.input} />
        <Text style={styles.inputLabel}>TRANSACTION DATE (YYYY-MM-DD)</Text>
        <TextInput value={transactionDate} onChangeText={(value) => { setTransactionDate(value); setTransactionError(''); }} placeholder="YYYY-MM-DD" placeholderTextColor="#64748B" style={styles.input} />
        <Text style={styles.inputLabel}>DESCRIPTION <Text style={styles.optional}>(OPTIONAL)</Text></Text>
        <TextInput value={transactionDescription} onChangeText={setTransactionDescription} multiline placeholder="What was this for?" placeholderTextColor="#64748B" style={[styles.input, styles.transactionNotes]} />
        {transactionError ? <Text style={styles.errorText}>{transactionError}</Text> : null}
      </View>
      <View style={styles.formButtons}>
        <Pressable style={styles.cancelButton} onPress={() => { setTransactionDraft(undefined); setMode('profile'); }}><Text style={styles.cancelText}>Cancel</Text></Pressable>
        <Pressable style={styles.saveButton} onPress={savePersonTransaction}><Text style={styles.saveText}>{transactionDraft.id ? 'Save changes' : 'Save transaction'}</Text></Pressable>
      </View>
    </ScrollView></Page>;
  }
  if (mode === 'profile' && selected && financialSummary) {
    const netBalance = financialSummary.netBalancePaise;
    const settlementStatus = netBalance > 0
      ? `${selected.name} owes you ${formatINR(netBalance)}`
      : netBalance < 0
        ? `You owe ${selected.name} ${formatINR(Math.abs(netBalance))}`
        : 'Settled';
    const transactionLabels: Record<TransactionType, string> = {
      lent: 'Money lent',
      borrowed: 'Money borrowed',
      repaymentReceived: 'Repayment received',
      repaymentMade: 'Repayment made',
    };
    return <Page><ScrollView contentContainerStyle={pageStyle}><FormHeader title="Person profile" onBack={() => setMode('list')} /><View style={styles.profileHero}><Avatar person={selected} size={90} /><Text style={styles.profileName}>{selected.name}</Text><View style={styles.profileActions}><Pressable style={styles.primaryProfileButton} onPress={() => openTransactionForm()}><Text style={styles.primaryProfileButtonText}>Add Transaction</Text></Pressable><Pressable style={styles.outlineButton} onPress={openEditPerson}><Text style={styles.outlineButtonText}>Edit person</Text></Pressable><Pressable style={styles.deleteButton} onPress={deletePerson}><Text style={styles.deleteText}>Delete</Text></Pressable></View></View><Text style={styles.sectionLabel}>FINANCIAL SUMMARY</Text><View style={styles.summaryCard}><FinancialRow label="Total money lent" amount={financialSummary.lent} /><FinancialRow label="Total money borrowed" amount={financialSummary.borrowed} /><FinancialRow label="Repayments received" amount={financialSummary.repaymentReceived} /><FinancialRow label="Repayments made" amount={financialSummary.repaymentMade} /><View style={styles.summaryDivider} /><FinancialRow label="Outstanding receivable" amount={financialSummary.receivablePaise} signed /><FinancialRow label="Outstanding payable" amount={financialSummary.payablePaise} signed /><FinancialRow label="Net balance" amount={netBalance} signed strong /><Text style={styles.settlementStatus}>{settlementStatus}</Text></View><Text style={styles.sectionLabel}>TRANSACTION HISTORY ({selectedTransactions.length})</Text><View style={styles.peopleCard}>{selectedTransactions.length === 0 ? <Text style={styles.historyEmpty}>No transactions for {selected.name} yet.</Text> : selectedTransactions.map((item, index) => <View key={item.id}><View style={styles.historyRow}><View style={{ flex: 1 }}><Text style={styles.personName}>{transactionLabels[item.type]}</Text><Text style={styles.profileHint}>{new Date(item.createdAt).toLocaleDateString('en-IN')}{item.description ? ` · ${item.description}` : ''}</Text></View><Text style={styles.historyAmount}>{formatINR(item.amountPaise)}</Text><View style={styles.transactionActions}><Pressable accessibilityRole="button" accessibilityLabel={`Edit ${transactionLabels[item.type]}`} onPress={() => openTransactionForm(item)}><Text style={styles.transactionEdit}>Edit</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Delete ${transactionLabels[item.type]}`} onPress={() => deletePersonTransaction(item)}><Text style={styles.transactionDelete}>Delete</Text></Pressable></View></View>{index < selectedTransactions.length - 1 && <View style={styles.divider} />}</View>)}</View></ScrollView></Page>;
  }
  return <Page><ScrollView contentContainerStyle={pageStyle}><View style={styles.listHeader}><View><Text style={styles.eyebrow}>PEOPLE</Text><Text style={styles.title}>Your people</Text><Text style={styles.subtitle}>Keep track of the people you transact with.</Text></View><Pressable style={styles.addButton} onPress={openNewPerson}><Text style={styles.addIcon}>+</Text><Text style={styles.addText}>Add</Text></Pressable></View>{people.length === 0 ? <View style={styles.emptyCard}><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>♙</Text></View><Text style={styles.emptyTitle}>No people yet</Text><Text style={styles.emptyCopy}>Add someone to keep future lending and borrowing activity organized in one place.</Text><Pressable style={styles.emptyButton} onPress={openNewPerson}><Text style={styles.emptyButtonText}>Add your first person</Text></Pressable></View> : <><Text style={styles.sectionLabel}>{people.length} {people.length === 1 ? 'PERSON' : 'PEOPLE'}</Text><View style={styles.peopleCard}>{people.map((person, index) => <View key={person.id}><Pressable style={styles.personRow} onPress={() => { setSelectedId(person.id); setMode('profile'); }}><Avatar person={person} /><Text style={styles.personName}>{person.name}</Text><Text style={styles.chevron}>›</Text></Pressable>{index < people.length - 1 && <View style={styles.divider} />}</View>)}</View></>}</ScrollView></Page>;
}

function Page({ children }: { children: React.ReactNode }) { return <View style={styles.screen}><SafeAreaView style={styles.safe} edges={['left', 'right']}>{children}</SafeAreaView></View>; }
function FormHeader({ title, onBack }: { title: string; onBack: () => void }) { return <View style={styles.formHeader}><Pressable hitSlop={12} onPress={onBack} style={styles.backButton}><Text style={styles.backIcon}>‹</Text></Pressable><Text style={styles.formTitle}>{title}</Text><View style={styles.headerSpacer} /></View>; }
function FinancialRow({ label, amount, signed = false, strong = false }: { label: string; amount: number; signed?: boolean; strong?: boolean }) {
  const formattedAmount = signed && amount < 0 ? `-${formatINR(Math.abs(amount))}` : formatINR(amount);
  return <View style={styles.financialRow}><Text style={[styles.financialLabel, strong && styles.financialStrong]}>{label}</Text><Text style={[styles.financialAmount, strong && styles.financialStrong]}>{formattedAmount}</Text></View>;
}

const styles = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0B1120'},safe:{flex:1},content:{width:'100%',maxWidth:820,alignSelf:'center',paddingHorizontal:20,gap:20},listHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'},eyebrow:{color:'#64748B',fontSize:11,fontWeight:'700',letterSpacing:1.4},title:{color:'#F8FAFC',fontSize:31,fontWeight:'700',letterSpacing:-.8,marginTop:5},subtitle:{color:'#94A3B8',fontSize:13,marginTop:7,maxWidth:260,lineHeight:19},addButton:{height:39,borderRadius:10,paddingHorizontal:12,backgroundColor:'#38BDF8',flexDirection:'row',alignItems:'center',gap:5},addIcon:{fontSize:19,color:'#082F49',fontWeight:'700',lineHeight:20},addText:{fontSize:13,color:'#082F49',fontWeight:'800'},emptyCard:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:28,alignItems:'center',marginTop:30},emptyIcon:{width:58,height:58,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:'#38BDF820',borderWidth:1,borderColor:'#38BDF855'},emptyIconText:{color:'#38BDF8',fontSize:28},emptyTitle:{color:'#F8FAFC',fontSize:18,fontWeight:'700',marginTop:18},emptyCopy:{color:'#94A3B8',fontSize:13,textAlign:'center',lineHeight:20,marginTop:8,maxWidth:300},emptyButton:{backgroundColor:'#38BDF8',borderRadius:10,paddingHorizontal:15,paddingVertical:11,marginTop:21},emptyButtonText:{color:'#082F49',fontSize:13,fontWeight:'800'},sectionLabel:{color:'#64748B',fontSize:11,fontWeight:'700',letterSpacing:1.2,marginTop:6},peopleCard:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,overflow:'hidden'},personRow:{minHeight:72,alignItems:'center',flexDirection:'row',paddingHorizontal:16,gap:12},avatar:{alignItems:'center',justifyContent:'center',backgroundColor:'#172A3F',borderWidth:1,borderColor:'#334155',overflow:'hidden'},avatarInitial:{color:'#7DD3FC',fontWeight:'800'},personName:{flex:1,color:'#F8FAFC',fontSize:15,fontWeight:'700'},chevron:{color:'#94A3B8',fontSize:27,fontWeight:'300'},divider:{height:StyleSheet.hairlineWidth,backgroundColor:'#334155',marginLeft:76},formHeader:{height:46,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},backButton:{width:40,height:40,justifyContent:'center'},backIcon:{color:'#F8FAFC',fontSize:35,fontWeight:'300',marginTop:-5},formTitle:{color:'#F8FAFC',fontSize:18,fontWeight:'700'},headerSpacer:{width:40},formCard:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:18,gap:12},inputLabel:{color:'#94A3B8',fontSize:11,fontWeight:'800',letterSpacing:1.1},optional:{color:'#64748B',fontWeight:'600'},photoRow:{flexDirection:'row',alignItems:'center',gap:15,marginBottom:12},photoPicker:{position:'relative'},photoAdd:{position:'absolute',right:-3,bottom:-3,width:27,height:27,borderRadius:14,backgroundColor:'#38BDF8',borderWidth:2,borderColor:'#1E293B',alignItems:'center',justifyContent:'center'},photoAddText:{color:'#082F49',fontSize:20,fontWeight:'800',lineHeight:22},photoActions:{gap:9,flex:1},photoHint:{color:'#94A3B8',fontSize:13,lineHeight:18},outlineButton:{borderWidth:1,borderColor:'#475569',backgroundColor:'#172A3F',borderRadius:10,paddingVertical:10,paddingHorizontal:13,alignSelf:'flex-start'},outlineButtonText:{color:'#E2E8F0',fontSize:13,fontWeight:'700'},removeText:{color:'#F87171',fontSize:13,fontWeight:'700',paddingLeft:2},input:{height:48,backgroundColor:'#0F172A',borderWidth:1,borderColor:'#475569',borderRadius:10,paddingHorizontal:13,color:'#F8FAFC',fontSize:15},inputError:{borderColor:'#F87171'},errorText:{color:'#F87171',fontSize:12,marginTop:-5},formButtons:{flexDirection:'row',gap:10,justifyContent:'flex-end'},cancelButton:{paddingVertical:12,paddingHorizontal:15},cancelText:{color:'#94A3B8',fontSize:13,fontWeight:'700'},saveButton:{backgroundColor:'#38BDF8',borderRadius:10,paddingVertical:12,paddingHorizontal:16},saveText:{color:'#082F49',fontSize:13,fontWeight:'800'},profileHero:{alignItems:'center',backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:24},profileName:{color:'#F8FAFC',fontSize:22,fontWeight:'700',marginTop:13},profileHint:{color:'#94A3B8',fontSize:13,textAlign:'center',marginTop:7},profileActions:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:10,marginTop:20},primaryProfileButton:{borderRadius:10,paddingVertical:10,paddingHorizontal:13,backgroundColor:'#38BDF8'},primaryProfileButtonText:{color:'#082F49',fontSize:13,fontWeight:'800'},summaryCard:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:16,gap:13},financialRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12},financialLabel:{color:'#94A3B8',fontSize:13,flex:1},financialAmount:{color:'#F8FAFC',fontSize:13,fontWeight:'700'},financialStrong:{color:'#7DD3FC',fontSize:15,fontWeight:'800'},summaryDivider:{height:StyleSheet.hairlineWidth,backgroundColor:'#334155'},settlementStatus:{color:'#F8FAFC',fontSize:14,fontWeight:'700',textAlign:'center',marginTop:2},transactionPerson:{color:'#F8FAFC',fontSize:15,fontWeight:'700'},transactionTypeChoices:{flexDirection:'row',flexWrap:'wrap',gap:8},transactionTypeChoice:{borderRadius:9,borderWidth:1,borderColor:'#475569',backgroundColor:'#0F172A',paddingHorizontal:11,paddingVertical:9},transactionTypeChoiceActive:{backgroundColor:'#38BDF820',borderColor:'#38BDF8'},transactionTypeText:{color:'#CBD5E1',fontSize:12,fontWeight:'700'},transactionTypeTextActive:{color:'#7DD3FC'},transactionNotes:{height:82,paddingTop:12,textAlignVertical:'top'},historyRow:{minHeight:76,paddingHorizontal:16,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:12,flexWrap:'wrap'},historyAmount:{color:'#F8FAFC',fontSize:13,fontWeight:'700'},transactionActions:{flexDirection:'row',gap:12},transactionEdit:{color:'#38BDF8',fontSize:12,fontWeight:'700'},transactionDelete:{color:'#F87171',fontSize:12,fontWeight:'700'},historyEmpty:{color:'#94A3B8',padding:18,textAlign:'center'},deleteButton:{borderWidth:1,borderColor:'#F8717155',borderRadius:10,paddingVertical:10,paddingHorizontal:13,backgroundColor:'#F8717114'},deleteText:{color:'#F87171',fontSize:13,fontWeight:'700'},
});
