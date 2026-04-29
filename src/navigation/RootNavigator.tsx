import type { JSX } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuthStore } from '@/stores/authStore';

import { AppStack } from './AppStack';
import { AuthStack } from './AuthStack';

export function RootNavigator(): JSX.Element {
  const status = useAuthStore((state) => state.status);

  if (status === 'bootstrapping') {
    return (
      <View style={styles.bootstrap}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {status === 'authenticated' ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bootstrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
