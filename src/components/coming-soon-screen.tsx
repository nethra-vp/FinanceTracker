import { StyleSheet, Text, View } from 'react-native';

export function ComingSoonScreen({ title }: { title: string }) {
  return <View style={styles.screen}><Text style={styles.title}>{title}</Text><Text style={styles.copy}>This space is coming soon.</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1120', padding: 24 },
  title: { color: '#F8FAFC', fontSize: 24, fontWeight: '700' },
  copy: { color: '#94A3B8', fontSize: 14, marginTop: 8 },
});
