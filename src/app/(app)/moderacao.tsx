import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AnotacaoModeracaoItem } from '@/components/anotacao-moderacao-item';
import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { MensagemErro } from '@/components/mensagem-erro';
import { PrimaryButton } from '@/components/primary-button';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import type { AnotacaoModeracao } from '@/models/usuario';
import { api } from '@/services/api';

// MODERAÇÃO — src/app/(app)/moderacao.tsx -> rota "/moderacao"
//
// Esta tela só pode ser acessada por moderadores e administradores.
// O Stack.Protected controla a navegação no app, e o servidor também
// verifica o papel antes de devolver as anotações.

export default function ModeracaoScreen() {
  const { token } = useAuth();

  const [anotacoes, setAnotacoes] = useState<AnotacaoModeracao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    setErro(null);
    setCarregando(true);

    try {
      setAnotacoes(await api.listarAnotacoesModeracao(token));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <FlatList
      style={styles.tela}
      contentContainerStyle={styles.conteudo}
      data={anotacoes}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <AnotacaoModeracaoItem anotacao={item} />}
      ItemSeparatorComponent={() => <View style={styles.separador} />}
      ListHeaderComponent={
        <View style={styles.cabecalho}>
          <Header
            title="Anotações"
            subtitle="Todas as anotações cadastradas e seus autores"
          />
          <MensagemErro>{erro}</MensagemErro>
          <PrimaryButton
            label={carregando ? 'Atualizando…' : 'Atualizar'}
            variant="secondary"
            onPress={carregar}
            disabled={carregando}
          />
        </View>
      }
      ListEmptyComponent={
        carregando ? <EmptyState titulo="Carregando…" /> : null
      }
    />
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  conteudo: {
    padding: Spacing.lg,
  },
  cabecalho: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  separador: {
    height: Spacing.sm,
  },
});