import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import HabitTracker from './src/HabitTracker';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <HabitTracker />
    </SafeAreaProvider>
  );
}