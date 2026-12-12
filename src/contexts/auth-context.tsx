import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { Sessao, Usuario } from '@/models/usuario';
import { ApiError, api, configurarAoReceber401 } from '@/services/api';

const CHAVE_SESSAO = '@aula06:sessao';

interface AuthContextValue {
  usuario: Usuario | null;
  token: string | null;
  carregando: boolean;
  inicializando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (nome: string, email: string, senha: string) => Promise<void>;
  sair: (motivo?: 'voluntaria' | 'expirada') => Promise<void>;
  avisoSessaoExpirada: boolean;
  limparAvisoSessaoExpirada: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [inicializando, setInicializando] = useState(true);
  const [avisoSessaoExpirada, setAvisoSessaoExpirada] = useState(false);

  const entrar = useCallback(async (email: string, senha: string) => {
    setCarregando(true);

    try {
      const novaSessao = await api.login(email, senha);
      await AsyncStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao));
      setSessao(novaSessao);
      setAvisoSessaoExpirada(false);
    } finally {
      setCarregando(false);
    }
  }, []);

  const cadastrar = useCallback(async (nome: string, email: string, senha: string) => {
    setCarregando(true);

    try {
      const novaSessao = await api.cadastrar(nome, email, senha);
      await AsyncStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao));
      setSessao(novaSessao);
      setAvisoSessaoExpirada(false);
    } finally {
      setCarregando(false);
    }
  }, []);

  const sair = useCallback(async (motivo: 'voluntaria' | 'expirada' = 'voluntaria') => {
    if (motivo === 'voluntaria' && sessao) {
      await api.sair(sessao.token).catch(() => {});
    }

    await AsyncStorage.removeItem(CHAVE_SESSAO);
    setSessao(null);
    setAvisoSessaoExpirada(motivo === 'expirada');
  }, [sessao]);

  const limparAvisoSessaoExpirada = useCallback(() => {
    setAvisoSessaoExpirada(false);
  }, []);

  useEffect(() => {
    configurarAoReceber401(() => {
      void sair('expirada');
    });

    return () => configurarAoReceber401(null);
  }, [sair]);

  useEffect(() => {
    async function restaurarSessao() {
      try {
        const sessaoSalva = await AsyncStorage.getItem(CHAVE_SESSAO);

        if (!sessaoSalva) return;

        const sessaoArmazenada: Sessao = JSON.parse(sessaoSalva);
        const usuarioAtualizado = await api.perfil(sessaoArmazenada.token);

        setSessao({
          token: sessaoArmazenada.token,
          usuario: usuarioAtualizado,
        });
      } catch (erro) {
        if (erro instanceof ApiError && erro.status === 0) {
          // Servidor indisponível: preserva a sessão para tentar novamente.
          setSessao(null);
          return;
        }

        // Token inválido ou outro erro: descarta a sessão salva.
        await AsyncStorage.removeItem(CHAVE_SESSAO);
        setSessao(null);
      } finally {
        setInicializando(false);
      }
    }

    void restaurarSessao();
  }, []);

  const valorContexto = useMemo(
    () => ({
      usuario: sessao?.usuario ?? null,
      token: sessao?.token ?? null,
      carregando,
      inicializando,
      entrar,
      cadastrar,
      sair,
      avisoSessaoExpirada,
      limparAvisoSessaoExpirada,
    }),
    [
      sessao,
      carregando,
      inicializando,
      entrar,
      cadastrar,
      sair,
      avisoSessaoExpirada,
      limparAvisoSessaoExpirada,
    ],
  );

  return (
    <AuthContext value={valorContexto}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return contexto;
}