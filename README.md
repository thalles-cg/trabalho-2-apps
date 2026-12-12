# Trabalho Prático II — Autenticação, Contexto e Rotas Protegidas

Aplicativo desenvolvido em React Native com Expo Router e TypeScript, acompanhado de uma API em Node.js e Express. O projeto demonstra autenticação, gerenciamento de sessão com Context API, rotas protegidas por autenticação e papel do usuário, consulta de anotações e persistência de sessão com AsyncStorage.

## Identificação

- **Disciplina:** Desenvolvimento de Aplicativos
- **Trabalho:** Trabalho Prático II
- **Aluno:** Thalles Cardoso Gutierres

## Tecnologias utilizadas

| Tecnologia | Utilização |
| --- | --- |
| React Native | Desenvolvimento do aplicativo |
| Expo e Expo Router | Execução e navegação |
| TypeScript | Tipagem do aplicativo |
| Context API | Compartilhamento do estado de autenticação |
| AsyncStorage | Persistência local da sessão |
| Node.js | Execução do servidor |
| Express | API HTTP |
| JavaScript | Implementação do servidor |

## Organização do projeto

O projeto contém um aplicativo desenvolvido com React Native e Expo, localizado na raiz do repositório, e um servidor desenvolvido com Node.js e Express, localizado na pasta `server/`.

O aplicativo realiza as requisições à API para autenticação, gerenciamento de anotações e consulta das funcionalidades administrativas e de moderação.

## Como executar

São necessários dois terminais.

### 1. Servidor

Na raiz do projeto:

```bash
cd server
npm install
npm start
```

O servidor será iniciado na porta `3000`.

### 2. Aplicativo

Em outro terminal, na raiz do projeto:

```bash
npm install
npx expo start
```

Depois, utilize as opções do Expo para abrir o aplicativo no navegador, emulador ou dispositivo compatível.

### Contas de teste

O servidor disponibiliza as seguintes contas ao iniciar:

| E-mail | Senha | Papel |
| --- | --- | --- |
| `ana@ifrs.edu.br` | `123456` | Usuário |
| `moderador@ifrs.edu.br` | `mod123` | Moderador |
| `admin@ifrs.edu.br` | `admin123` | Administrador |

As contas e os dados são mantidos em memória. Portanto, são perdidos quando o processo do servidor é reiniciado.

Contas cadastradas pelo aplicativo também ficam disponíveis somente enquanto o servidor estiver em execução.

### Configuração do endereço da API

O aplicativo identifica automaticamente o endereço do servidor por meio do endereço do computador em que o Expo está sendo executado, utilizando a porta `3000`.

Caso seja necessário informar outro endereço, é possível configurar a variável `EXPO_PUBLIC_API_URL`.

No PowerShell:

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.0.10:3000"
npx expo start
```

O endereço deve corresponder ao computador em que o servidor está sendo executado. Em dispositivos físicos, ambos precisam estar acessíveis pela mesma rede.

## Context API e gerenciamento da autenticação

O estado da autenticação é centralizado em `src/contexts/auth-context.tsx`, por meio do `AuthProvider` e do hook `useAuth`.

Essa abordagem evita que informações como usuário e token precisem ser repassadas manualmente entre componentes por meio de propriedades.

O contexto disponibiliza:

- `usuario`: dados do usuário autenticado ou `null`.
- `token`: token da sessão ou `null`.
- `entrar`: realiza o login.
- `cadastrar`: registra uma conta e inicia a sessão.
- `sair`: encerra a sessão.
- `carregando`: indica operações de autenticação em andamento.
- `inicializando`: indica a restauração inicial da sessão.
- `avisoSessaoExpirada`: informa que uma sessão expirou.
- `limparAvisoSessaoExpirada`: limpa o aviso de sessão expirada.

O hook `useAuth` permite que os componentes consumidores acessem esses valores. Seu uso fora do `AuthProvider` provoca um erro, evitando a utilização incorreta do contexto.

## Proteção das rotas

O aplicativo utiliza `Stack.Protected`, do Expo Router, para controlar quais rotas ficam disponíveis conforme o estado de autenticação e o papel do usuário.

### Rotas de autenticação

O grupo `(auth)` contém as telas de login e cadastro. Essas rotas ficam disponíveis quando não existe usuário autenticado.

### Rotas autenticadas

O grupo `(app)` contém as funcionalidades disponíveis após a autenticação.

O layout raiz consulta o contexto para determinar se o usuário está autenticado. Quando o estado muda, as rotas protegidas são atualizadas automaticamente.

Não é necessário chamar `router.replace()` após login ou logout: a alteração do estado de autenticação faz com que o layout atualize as rotas disponíveis.

### Controle por papel

Além da autenticação, algumas rotas dependem do papel do usuário:

| Funcionalidade | Usuário | Moderador | Admin |
| --- | :---: | :---: | :---: |
| Início | Sim | Sim | Sim |
| Anotações | Sim | Sim | Sim |
| Perfil | Sim | Sim | Sim |
| Moderação | Não | Sim | Sim |
| Administração | Não | Não | Sim |

O layout do grupo `(app)` utiliza guards específicos para restringir as telas de moderação e administração.

A tela inicial também controla a exibição dos links conforme o papel do usuário. Entretanto, esconder um link não é suficiente para proteger uma funcionalidade: o servidor também verifica as permissões em cada requisição.

## 4.1 Sessão expirada (401)

O tratamento de respostas HTTP `401` é centralizado em `src/services/api.ts`.

Quando uma requisição autenticada recebe `401`, o serviço aciona o callback configurado pelo contexto de autenticação. O `AuthProvider` encerra a sessão, remove os dados persistidos e informa que a sessão expirou.

O comportamento é diferente para outros códigos:

- **401 — Não autorizado:** encerra a sessão autenticada.
- **403 — Proibido:** mantém a sessão, pois o usuário está autenticado, mas não possui permissão para realizar a operação.
- **Status 0:** representa uma falha de comunicação com o servidor.

O login também apresenta um aviso quando o usuário precisa entrar novamente porque sua sessão anterior expirou.

O tratamento centralizado evita que cada tela precise implementar individualmente uma verificação para respostas `401`.

### Arquivos alterados

- `src/services/api.ts`: centraliza a identificação de respostas `401` em requisições autenticadas e aciona o callback configurado.
- `src/contexts/auth-context.tsx`: configura o callback para encerrar a sessão e informar que ela expirou.
- `src/app/(auth)/login.tsx`: apresenta o aviso de sessão expirada na tela de login.

## 4.2 Carregamento durante a autenticação

O estado `carregando` pertence ao `AuthContext` e é atualizado durante as operações de login e cadastro.

Enquanto uma dessas operações está em andamento, o layout raiz apresenta um indicador de atividade e a mensagem correspondente.

O uso de `try/finally` garante que o estado de carregamento seja encerrado mesmo quando uma operação falha.

Os erros das operações continuam sendo tratados pelas telas responsáveis, permitindo apresentar mensagens de falha ao usuário.

### Preservação do erro de login

O erro de login é armazenado no estado local da tela de login. Durante a autenticação, a tela de espera é exibida pelo layout raiz, sem desmontar a tela de login.

Assim, caso a autenticação falhe, o estado local continua existindo, o indicador de carregamento desaparece e a mensagem de erro permanece visível.

Se a tela de login fosse desmontada durante a operação, seu estado local seria perdido, incluindo a mensagem de erro.

### Arquivos alterados

- `src/contexts/auth-context.tsx`: adiciona e controla o estado `carregando` durante login e cadastro.
- `src/app/_layout.tsx`: apresenta a tela de espera durante as operações de autenticação.
- `src/app/(auth)/login.tsx`: utiliza o estado de carregamento e mantém o tratamento dos erros de login.
- `src/app/(auth)/cadastro.tsx`: utiliza o estado de carregamento durante o cadastro.

## 4.3 Consulta individual de anotações

A tela de anotações apresenta os registros pertencentes ao usuário autenticado.

Ao selecionar uma anotação, o aplicativo navega para a rota dinâmica `/anotacoes/[id]`. A tela de detalhes consulta o servidor utilizando o identificador recebido na rota.

A consulta possui três estados:

- **Carregamento:** enquanto a requisição está em andamento.
- **Erro:** quando a anotação não pode ser encontrada ou ocorre uma falha na consulta.
- **Sucesso:** quando os dados são recebidos e apresentados.

A data da anotação é apresentada no formato `29/09/2026 às 14:32`.

No servidor, a rota `GET /anotacoes/:id` verifica se a anotação existe e pertence ao usuário autenticado. Caso contrário, retorna `404`, evitando disponibilizar anotações de outros usuários.

### Organização da rota de detalhes

A rota dinâmica `[id].tsx` está dentro do grupo `(app)` para herdar a proteção de autenticação definida no layout desse grupo. Dessa forma, somente usuários autenticados podem acessar os detalhes das anotações.

Se a rota estivesse fora de `(app)`, não herdaria essa proteção e precisaria de uma verificação de autenticação própria ou de outro grupo protegido.

### Arquivos alterados

- `server/banco.js`: adiciona a função para localizar uma anotação pertencente a determinado usuário.
- `server/index.js`: implementa a rota `GET /anotacoes/:id`, com autenticação e resposta `404` quando a anotação não existe ou não pertence ao usuário.
- `src/services/api.ts`: adiciona o método para consultar uma anotação pelo identificador.
- `src/models/usuario.ts`: adiciona a tipagem utilizada para representar uma anotação.
- `src/app/(app)/anotacoes.tsx`: reorganizado para `src/app/(app)/anotacoes/index.tsx`, mantendo a listagem na rota `/anotacoes`.
- `src/app/(app)/anotacoes/[id].tsx`: implementa a tela de detalhes e os estados de carregamento, erro e sucesso.
- `src/components/anotacao-item.tsx`: permite selecionar uma anotação e acessar sua tela de detalhes.

## 4.4 Papel de moderador

O projeto introduz o papel `moderador`, além dos papéis `usuario` e `admin`.

A conta de teste do moderador é criada pelo servidor junto com as demais contas iniciais.

A tela `/moderacao` permite consultar todas as anotações cadastradas, incluindo a identificação de seus autores.

O endpoint `GET /moderacao/anotacoes` permite o acesso somente a usuários com papel `moderador` ou `admin`.

A proteção é realizada no servidor por meio do middleware `somentePapeis(...)`. Dessa forma, usuários comuns recebem `403` ao tentar acessar a funcionalidade, mesmo que tentem chamar diretamente o endpoint.

A administração permanece exclusiva do papel `admin`.

### Arquivos alterados para adicionar o papel de moderador

- `server/banco.js`: adiciona a conta de teste do moderador e a função para listar todas as anotações com a identificação de seus autores.
- `server/index.js`: inclui o papel de moderador, o middleware de autorização por papéis e a rota `GET /moderacao/anotacoes`, além de disponibilizar a conta na listagem inicial.
- `src/app/(app)/_layout.tsx`: adiciona a proteção da rota de moderação para permitir o acesso somente a moderadores e administradores.
- `src/app/(app)/index.tsx`: adiciona o link para a tela de moderação, exibido conforme o papel do usuário.
- `src/app/(app)/moderacao.tsx`: implementa a tela de moderação, que consulta e apresenta as anotações e seus respectivos autores.
- `src/components/anotacao-moderacao-item.tsx`: implementa o componente responsável por apresentar cada anotação e a identificação de seu autor.
- `src/models/usuario.ts`: atualiza as tipagens para contemplar o papel de moderador.
- `src/services/api.ts`: adiciona o método responsável por consultar as anotações disponíveis para moderação.

## 4.5 Persistência da sessão com AsyncStorage

O aplicativo utiliza `@react-native-async-storage/async-storage` para manter os dados da sessão entre execuções.

Após login ou cadastro bem-sucedido, o token e os dados da sessão são armazenados localmente.

Ao iniciar o aplicativo, o `AuthProvider`:

1. Consulta o AsyncStorage para verificar se existe uma sessão salva.
2. Caso exista, utiliza o token para consultar `GET /auth/me`.
3. Se o servidor validar o token, restaura o usuário e disponibiliza as rotas autenticadas.
4. Se o servidor responder `401`, descarta a sessão salva e solicita um novo login.
5. Se ocorrer uma falha de comunicação com status `0`, preserva o token armazenado, mas não considera o usuário autenticado naquela inicialização.

O estado `inicializando` impede que as telas de autenticação ou do aplicativo sejam apresentadas antes da conclusão da tentativa de restauração. Durante esse processo, é exibida a mensagem `Restaurando sessão...`.

No logout, o aplicativo remove os dados da sessão armazenados localmente e retorna à tela de login por meio da atualização do estado de autenticação.

### Servidor indisponível durante a restauração

Se o servidor estiver indisponível durante a inicialização, a requisição falha com status `0`. Nesse caso, o aplicativo preserva o token no AsyncStorage, mas apresenta a tela de login, sem considerar o usuário autenticado.

Quando o servidor voltar, uma nova inicialização permite tentar restaurar a sessão novamente.

Se o processo do servidor tiver sido reiniciado, as sessões anteriores terão sido perdidas, pois são mantidas em memória. Nesse caso, o servidor responde `401` ao receber um token antigo, e o aplicativo descarta a sessão salva, solicitando um novo login.

### Arquivos alterados

- `package.json`: adiciona a dependência `@react-native-async-storage/async-storage`.
- `package-lock.json`: registra a dependência e suas dependências correspondentes.
- `src/contexts/auth-context.tsx`: implementa o armazenamento, a restauração e a remoção dos dados da sessão.
- `src/services/api.ts`: identifica falhas de comunicação com status `0`, permitindo distinguir indisponibilidade do servidor de respostas HTTP.
- `src/app/_layout.tsx`: apresenta a tela de espera durante a restauração inicial da sessão.

## 4.6 Análise das renderizações do AuthProvider

O `AuthProvider` concentra o estado de autenticação e disponibiliza seus valores por meio da Context API. Quando o objeto passado na propriedade `value` do Provider muda, os componentes que consomem esse contexto são atualizados para receber os novos valores. Isso pode provocar renderizações desnecessárias quando o objeto ou suas funções são recriados, mesmo que os dados relevantes para determinado consumidor não tenham mudado.

Neste projeto, isso merece atenção porque o contexto é utilizado por diferentes telas e componentes. Quando o valor do contexto muda, os componentes que o consomem recebem a atualização, mesmo que estejam envolvidos por `React.memo`. Entretanto, o React Compiler está habilitado em `app.json`, por meio de `experiments.reactCompiler`, e pode otimizar automaticamente determinadas renderizações e referências. Portanto, a recriação de funções e objetos não significa, por si só, que todas as renderizações sejam necessariamente desnecessárias ou que exista um problema perceptível de desempenho.

Para explicitar a estabilização das referências e também permitir essa otimização independentemente do Compiler, foram utilizadas duas ferramentas do React:

- **`useCallback`:** memoriza as funções `entrar`, `cadastrar`, `sair` e `limparAvisoSessaoExpirada`, mantendo suas referências enquanto suas dependências não mudarem.
- **`useMemo`:** memoriza o objeto disponibilizado pelo `AuthContext`, recalculando-o somente quando algum dos valores ou funções utilizados como dependência mudar.

### Comparação experimental

Foram realizadas execuções com o React Compiler habilitado e desabilitado. Para observar as renderizações, foram adicionados temporariamente registros no console no início dos componentes `AuthProvider` e `SessaoAtual`. Os registros foram coletados durante o fluxo de inicialização, login, acesso ao perfil e logout.

| Componente | Compiler desabilitado | Compiler habilitado |
| --- | ---: | ---: |
| `AuthProvider` | 5 | 5 |
| `SessaoAtual` | 9 | 7 |

Nos testes realizados, o número de renderizações observadas em `AuthProvider` foi igual nas duas configurações. Em `SessaoAtual`, foram observadas duas renderizações a menos com o Compiler habilitado.

Esses números representam apenas as execuções realizadas e não comprovam, isoladamente, um ganho de desempenho causado pelo React Compiler. As medições ocorreram em ambiente de desenvolvimento, sujeito a renderizações adicionais, recompilações e comportamentos do próprio ambiente. Portanto, servem como evidência observacional, não como benchmark controlado.

A configuração final do projeto mantém o React Compiler habilitado, e o `AuthProvider` utiliza `useCallback` e `useMemo` para explicitar a estabilização das referências.

### Arquivos alterados

- `app.json`: mantém a configuração `experiments.reactCompiler` habilitada.
- `src/contexts/auth-context.tsx`: utiliza `useCallback` nas funções do contexto e `useMemo` no objeto disponibilizado pelo Provider.

## Estrutura de arquivos

```text
Trab2/
├── screenshots/
│   ├── tela-espera.png
│   ├── detalhe-anotacao.png
│   ├── moderacao.png
│   └── sessao-expirada.png
├── src/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── cadastro.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx
│   │       ├── index.tsx
│   │       ├── admin.tsx
│   │       ├── moderacao.tsx
│   │       ├── perfil.tsx
│   │       └── anotacoes/
│   │           ├── index.tsx
│   │           └── [id].tsx
│   ├── components/
│   ├── contexts/
│   │   └── auth-context.tsx
│   ├── models/
│   │   └── usuario.ts
│   └── services/
│       └── api.ts
└── server/
    ├── index.js
    ├── banco.js
    ├── package.json
    └── package-lock.json
```

## Endpoints da API

| Método | Rota | Autorização | Descrição |
| --- | --- | --- | --- |
| `GET` | `/` | Pública | Lista as contas de teste e apresenta informações e rotas disponíveis na API |
| `POST` | `/auth/cadastro` | Pública | Cadastra um usuário e inicia a sessão |
| `POST` | `/auth/login` | Pública | Autentica um usuário |
| `GET` | `/auth/me` | Autenticado | Consulta o usuário da sessão |
| `POST` | `/auth/logout` | Autenticado | Encerra a sessão |
| `GET` | `/anotacoes` | Autenticado | Lista as anotações do usuário |
| `POST` | `/anotacoes` | Autenticado | Cria uma anotação |
| `GET` | `/anotacoes/:id` | Autenticado | Consulta uma anotação do próprio usuário |
| `GET` | `/moderacao/anotacoes` | Moderador ou admin | Lista todas as anotações com seus autores |
| `GET` | `/usuarios` | Admin | Lista os usuários cadastrados |

As requisições autenticadas utilizam o cabeçalho:

```http
Authorization: Bearer <token>
```

A inclusão do token e o tratamento das respostas HTTP são centralizados em `src/services/api.ts`, evitando a repetição dessa lógica nas telas.

## Evidências

### Tela de espera durante a autenticação

![Tela de espera](screenshots/tela-espera.png)

### Detalhes de uma anotação

![Detalhe da anotação](screenshots/detalhe-anotacao.png)

### Tela de moderação

![Tela de moderação](screenshots/moderacao.png)

### Aviso de sessão expirada

![Aviso de sessão expirada](screenshots/sessao-expirada.png)

## Vídeo de apresentação

[Assistir ao vídeo de demonstração](https://youtu.be/rAkVRwvxmKk)