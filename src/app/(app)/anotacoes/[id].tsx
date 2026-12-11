import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { MensagemErro } from '@/components/mensagem-erro';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import type { Anotacao } from '@/models/usuario';
import { api } from '@/services/api';

export default function DetalheAnotacaoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();

  const [anotacao, setAnotacao] = useState<Anotacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregar() {
      setCarregando(true);
      setErro(null);

      try {
        const resultado = await api.buscarAnotacao(token, id);
        setAnotacao(resultado);
      } catch (e) {
        setErro(e instanceof Error ? e.message : 'Não foi possível carregar a anotação.');
      } finally {
        setCarregando(false);
      }
    }

    carregar();
  }, [id, token]);

  if (carregando) {
    return (
      <View style={styles.estado}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <EmptyState titulo="Carregando anotação..." />
      </View>
    );
  }

  if (erro || !anotacao) {
    return (
      <View style={styles.container}>
        <Header title="Detalhes da anotação" />
        <MensagemErro>{erro ?? 'Anotação não encontrada.'}</MensagemErro>
      </View>
    );
  }

  const data = new Date(anotacao.criadaEm);

  return (
    <View style={styles.container}>
      <Header title="Detalhes da anotação" />
      <View style={styles.anotacao}>
        <Text style={styles.texto}>{anotacao.texto}</Text>
        <Text style={styles.data}>
          {data.toLocaleDateString('pt-BR')} às{' '}
          {data.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: Spacing.lg,
    padding: Spacing.lg,
    backgroundColor: Colors.background,
  },
  estado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  anotacao: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  texto: {
    fontSize: 18,
    color: Colors.text,
  },
  data: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
});