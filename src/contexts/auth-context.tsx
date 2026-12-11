import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Sessao, Usuario } from '@/models/usuario';
import { api, configurarAoReceber401 } from '@/services/api';

interface AuthContextValue {
  usuario: Usuario | null;
  token: string | null;
  carregando: boolean;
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
  const [avisoSessaoExpirada, setAvisoSessaoExpirada] = useState(false);

  useEffect(() => {
    configurarAoReceber401(() => {
      void sair('expirada');
    });

    return () => configurarAoReceber401(null);
  }, []);

  async function entrar(email: string, senha: string) {
    setCarregando(true);

    try {
      const novaSessao = await api.login(email, senha);
      setSessao(novaSessao);
      setAvisoSessaoExpirada(false);
    } finally {
      setCarregando(false);
    }
  }

  async function cadastrar(nome: string, email: string, senha: string) {
    setCarregando(true);

    try {
      const novaSessao = await api.cadastrar(nome, email, senha);
      setSessao(novaSessao);
      setAvisoSessaoExpirada(false);
    } finally {
      setCarregando(false);
    }
  }

  async function sair(motivo: 'voluntaria' | 'expirada' = 'voluntaria') {
    if (motivo === 'voluntaria' && sessao) {
      await api.sair(sessao.token).catch(() => {});
    }

    setSessao(null);
    setAvisoSessaoExpirada(motivo === 'expirada');
  }

  return (
    <AuthContext
      value={{
        usuario: sessao?.usuario ?? null,
        token: sessao?.token ?? null,
        carregando,
        entrar,
        cadastrar,
        sair,
        avisoSessaoExpirada,
        limparAvisoSessaoExpirada: () => setAvisoSessaoExpirada(false),
      }}>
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