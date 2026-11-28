import { useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { dateInputValue, formatINR, maximumRepaymentPaise, outstandingFor, toPaise, transactionTimestamp, useFinance, type LendingTransaction, type TransactionType } from '@/context/finance-store';

const options: { value: TransactionType; label: string }[] = [{ value:'lent',label:'Money Lent' },{ value:'borrowed',label:'Money Borrowed' },{ value:'repaymentReceived',label:'Repayment Received' },{ value:'repaymentMade',label:'Repayment Made' }];
const label = (value: TransactionType) => options.find((x) => x.value === value)?.label ?? value;

export function LendingManagement() {
  const { personId: initial = '' } = useLocalSearchParams<{personId?:string}>(); const { people, transactions, saveTransaction, deleteTransaction } = useFinance(); const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<LendingTransaction | undefined>(); const [personId,setPersonId] = useState(initial); const [type,setType] = useState<TransactionType>('lent'); const [amount,setAmount] = useState(''); const [date,setDate] = useState(dateInputValue()); const [description,setDescription] = useState(''); const [error,setError] = useState(''); const [filter,setFilter] = useState(initial);
  const begin = (item?: LendingTransaction) => {
    const defaultPersonId = people.some((person) => person.id === initial)
      ? initial
      : people.some((person) => person.id === personId)
        ? personId
        : people[0]?.id ?? '';
    const selectedPersonId = item?.personId ?? defaultPersonId;
    setDraft(item ?? { id:'',personId:selectedPersonId,type:'lent',amountPaise:0,description:'',createdAt:'' });
    setPersonId(selectedPersonId);
    setType(item?.type ?? 'lent');
    setAmount(item ? String(item.amountPaise / 100) : '');
    setDate(dateInputValue(item?.createdAt));
    setDescription(item?.description ?? '');
    setError('');
  };
  const maxRepayment = type === 'repaymentReceived'
    ? maximumRepaymentPaise(transactions, personId, type, draft?.id)
    : null;
  const currentPayable = type === 'repaymentMade' ? outstandingFor(transactions, personId).payablePaise : null;
  const save = () => {
    const paise = toPaise(amount);
    if (!paise) return setError('Enter a valid positive amount, such as 100, 100.50, or .50.');
    const createdAt = transactionTimestamp(date);
    if (!createdAt) return setError('Enter a valid transaction date in YYYY-MM-DD format.');
    const result = saveTransaction({ id:draft?.id || undefined, createdAt, personId, type, amountPaise:paise, description:description.trim() });
    if (!result.valid) return setError(result.message);
    setDraft(undefined);
  };
  const remove = (item: LendingTransaction) => {
    const confirmed = () => {
      const result = deleteTransaction(item.id);
      if (!result.valid) {
        if (Platform.OS === 'web') window.alert(result.message);
        else Alert.alert('Cannot delete transaction', result.message);
      }
    };
    if (Platform.OS === 'web') { if (typeof window === 'undefined' || window.confirm('Delete this transaction?')) confirmed(); }
    else Alert.alert('Delete transaction?', 'This cannot be undone.', [{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:confirmed}]);
  };
  const shown = transactions.filter((x) => !filter || x.personId === filter).sort((a,b) => b.createdAt.localeCompare(a.createdAt)); const top = Platform.OS === 'web' ? 36 : Math.max(36,insets.top + 18);
  if (draft) return <Page><ScrollView contentContainerStyle={[s.content,{paddingTop:top,paddingBottom:120+insets.bottom}]}><Head title={draft.id ? 'Edit transaction' : 'Add transaction'} onBack={() => setDraft(undefined)} /><View style={s.card}><Label>PERSON</Label><View style={s.chips}>{people.map((p) => <Chip key={p.id} text={p.name} active={personId===p.id} onPress={() => { setPersonId(p.id); setError(''); }} />)}</View><Label>TRANSACTION TYPE</Label><View style={s.chips}>{options.map((o) => <Chip key={o.value} text={o.label} active={type===o.value} onPress={() => { setType(o.value); setError(''); }} />)}</View><Label>AMOUNT (INR)</Label><TextInput value={amount} onChangeText={(v)=>{setAmount(v);setError('');}} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#64748B" style={s.input}/>{maxRepayment !== null ? <Text style={s.meta}>Maximum repayment: {formatINR(maxRepayment)}</Text> : null}{currentPayable !== null ? <Text style={s.meta}>Current outstanding payable: {formatINR(currentPayable)}. Excess payments are shown as a negative outstanding balance.</Text> : null}<Label>TRANSACTION DATE (YYYY-MM-DD)</Label><TextInput value={date} onChangeText={(v)=>{setDate(v);setError('');}} placeholder="YYYY-MM-DD" placeholderTextColor="#64748B" style={s.input}/><Label>DESCRIPTION (OPTIONAL)</Label><TextInput value={description} onChangeText={setDescription} multiline placeholder="What was this for?" placeholderTextColor="#64748B" style={[s.input,s.notes]}/>{error ? <Text style={s.error}>{error}</Text> : null}</View><Pressable style={s.save} onPress={save}><Text style={s.saveText}>{draft.id ? 'Save changes' : 'Save transaction'}</Text></Pressable></ScrollView></Page>;
  return <Page><ScrollView contentContainerStyle={[s.content,{paddingTop:top,paddingBottom:120+insets.bottom}]}><View style={s.titleRow}><View><Text style={s.eyebrow}>LENDING & BORROWING</Text><Text style={s.title}>Shared money</Text><Text style={s.subtitle}>Track lending, borrowing, and repayments.</Text></View>{people.length ? <Pressable style={s.add} onPress={() => begin()}><Text style={s.addText}>+ Add</Text></Pressable> : null}</View>{!people.length ? <View style={s.empty}><Text style={s.name}>Add a person first</Text><Text style={s.subtitle}>Shared-money activity is linked to your People list.</Text></View> : <><Label>FILTER BY PERSON</Label><View style={s.chips}><Chip text="All" active={!filter} onPress={()=>setFilter('')} />{people.map((p)=><Chip key={p.id} text={p.name} active={filter===p.id} onPress={()=>setFilter(p.id)} />)}</View><Text style={s.section}>{shown.length} transaction{shown.length===1?'':'s'}</Text><View style={s.card}>{shown.length===0 ? <Text style={s.subtitle}>No matching transactions yet.</Text> : shown.map((item,index) => { const person=people.find((p)=>p.id===item.personId); return <View key={item.id}><View style={s.row}><View style={s.icon}><Text style={s.iconText}>{person?.name[0]?.toUpperCase() ?? '?'}</Text></View><View style={{flex:1}}><Text style={s.name}>{person?.name}</Text><Text style={s.meta}>{label(item.type)} · {new Date(item.createdAt).toLocaleDateString('en-IN')}</Text>{item.description ? <Text style={s.meta}>{item.description}</Text> : null}</View><View><Text style={s.amount}>{formatINR(item.amountPaise)}</Text><View style={s.actions}><Pressable onPress={()=>begin(item)}><Text style={s.edit}>Edit</Text></Pressable><Pressable onPress={()=>remove(item)}><Text style={s.delete}>Delete</Text></Pressable></View></View></View>{index<shown.length-1?<View style={s.line}/>:null}</View>; })}</View></>}</ScrollView></Page>;
}
function Page({children}:{children:React.ReactNode}) { return <View style={s.screen}><SafeAreaView style={{flex:1}} edges={['left','right']}>{children}</SafeAreaView></View>; }
function Head({title,onBack}:{title:string;onBack:()=>void}) { return <View style={s.head}><Pressable onPress={onBack}><Text style={s.back}>‹</Text></Pressable><Text style={s.section}>{title}</Text><View style={{width:20}}/></View>; }
function Label({children}:{children:React.ReactNode}) { return <Text style={s.label}>{children}</Text>; }
function Chip({text,active,onPress}:{text:string;active:boolean;onPress:()=>void}) { return <Pressable onPress={onPress} style={[s.chip,active&&s.chipOn]}><Text style={[s.chipText,active&&s.chipTextOn]}>{text}</Text></Pressable>; }
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#0B1120'},content:{maxWidth:820,width:'100%',alignSelf:'center',paddingHorizontal:20,gap:16},titleRow:{flexDirection:'row',justifyContent:'space-between'},eyebrow:{color:'#64748B',fontSize:11,fontWeight:'800',letterSpacing:1.2},title:{color:'#F8FAFC',fontSize:30,fontWeight:'700',marginTop:5},subtitle:{color:'#94A3B8',fontSize:13,marginTop:6},add:{backgroundColor:'#38BDF8',borderRadius:10,padding:12,alignSelf:'flex-start'},addText:{color:'#082F49',fontWeight:'800'},label:{color:'#94A3B8',fontSize:11,fontWeight:'800',letterSpacing:1},chips:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{borderRadius:9,borderWidth:1,borderColor:'#475569',backgroundColor:'#0F172A',paddingHorizontal:11,paddingVertical:9},chipOn:{backgroundColor:'#38BDF820',borderColor:'#38BDF8'},chipText:{color:'#CBD5E1',fontSize:12,fontWeight:'700'},chipTextOn:{color:'#7DD3FC'},card:{backgroundColor:'#1E293B',borderWidth:1,borderColor:'#334155',borderRadius:16,padding:16,gap:12},input:{height:48,borderRadius:10,borderWidth:1,borderColor:'#475569',backgroundColor:'#0F172A',paddingHorizontal:13,color:'#F8FAFC'},notes:{height:82,paddingTop:12},save:{backgroundColor:'#38BDF8',padding:14,borderRadius:10,alignItems:'center'},saveText:{color:'#082F49',fontWeight:'800'},error:{color:'#F87171',fontSize:12},head:{height:42,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},back:{color:'#F8FAFC',fontSize:35},section:{color:'#F8FAFC',fontSize:17,fontWeight:'700'},empty:{backgroundColor:'#1E293B',borderColor:'#334155',borderWidth:1,borderRadius:16,padding:24,alignItems:'center'},row:{flexDirection:'row',gap:10,alignItems:'flex-start'},icon:{width:38,height:38,borderRadius:19,backgroundColor:'#172A3F',alignItems:'center',justifyContent:'center'},iconText:{color:'#7DD3FC',fontWeight:'800'},name:{color:'#F8FAFC',fontSize:14,fontWeight:'700'},meta:{color:'#94A3B8',fontSize:11,marginTop:3},amount:{color:'#F8FAFC',fontWeight:'700'},actions:{flexDirection:'row',gap:10,marginTop:8},edit:{color:'#38BDF8',fontSize:11,fontWeight:'700'},delete:{color:'#F87171',fontSize:11,fontWeight:'700'},line:{height:StyleSheet.hairlineWidth,backgroundColor:'#334155',marginLeft:48,marginVertical:10}});
