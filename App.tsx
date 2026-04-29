import type { JSX } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthBootstrap } from '@/hooks/useAuthBootstrap';
import { RootNavigator } from '@/navigation/RootNavigator';

export default function App(): JSX.Element {
  useAuthBootstrap();

  return (
    <SafeAreaProvider>
      <RootNavigator />
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
