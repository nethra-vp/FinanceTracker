import { useLocalSearchParams } from 'expo-router';
import { LendingManagement } from '@/components/lending-management';
export default function LendingScreen() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  return <LendingManagement key={requestId ?? 'history'} />;
}
