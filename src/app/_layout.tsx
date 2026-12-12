import { Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/contexts/auth-context';

export default function RootLayout() {
  return (
    <AuthProvider>
      <RotasDoApp />
    </AuthProvider>
  );
}

function RotasDoApp() {
  const { usuario, carregando, inicializando } = useAuth();
  const logado = usuario !== null;

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.text,
          contentStyle: { backgroundColor: Colors.background },
        }}>
        <Stack.Protected guard={!logado}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={logado}>
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Screen name="+not-found" options={{ title: 'Rota não encontrada' }} />
      </Stack>

      {carregando || inicializando ? (
        <View style={styles.carregamento}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.mensagem}>
            {inicializando ? 'Restaurando sessão...' : 'Autenticando...'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  carregamento: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  mensagem: {
    color: Colors.text,
    fontSize: 16,
  },
});