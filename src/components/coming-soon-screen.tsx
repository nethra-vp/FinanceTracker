import { StyleSheet, Text, View } from 'react-native';

export function ComingSoonScreen({ title }: { title: string }) {
  return <View style={styles.screen}><View style={styles.content}><Text style={styles.title}>{title}</Text><Text style={styles.copy}>This space is coming soon.</Text></View></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0B1120' },
  content: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { color: '#F8FAFC', fontSize: 24, fontWeight: '700' },
  copy: { color: '#94A3B8', fontSize: 14, marginTop: 8 },
});
