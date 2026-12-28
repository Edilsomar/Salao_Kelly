# RF-004 — Autenticação e Cadastro

| Campo        | Valor                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID           | RF-004                                                                                                                                                          |
| Tipo         | Funcional (fundação)                                                                                                                                            |
| Quem executa | Equipe de desenvolvimento                                                                                                                                       |
| Depende de   | Nenhum (os demais RFs dependem deste)                                                                                                                           |
| Produto      | Sistema de Agendamento — Salão                                                                                                                                  |
| Entregável   | Cadastro de cliente, login por e-mail/senha com JWT, sessão persistida, proteção de rotas por perfil, logout e fluxo básico de recuperação/redefinição de senha |

## 1. Objetivo

Entregar a base de autenticação do sistema: cadastro de novos clientes, login com e-mail e senha (JWT via Supabase Auth), manutenção de sessão, proteção de rotas por perfil (`isSystem`, `isMainSystem`), logout e um fluxo de recuperação de senha. Esta é a fundação que todos os outros RFs utilizam para distinguir visitante, cliente, atendente e proprietário. Sem ela, nenhuma ação protegida pode ser executada.

## 2. História de usuário

Como novo visitante, quero criar uma conta com meu nome, e-mail, telefone e senha, para poder agendar serviços no salão. Como cliente cadastrado, quero entrar com meu e-mail e senha e permanecer autenticado enquanto uso o site, para não precisar fazer login repetidamente. Como qualquer usuário autenticado, quero sair a qualquer momento e ter a certeza de que minha sessão foi encerrada com segurança.

## 3. Requisitos funcionais

Cada linha abaixo é uma entrega independente, revisável e testável, na ordem em que deve ser construída.

RF-004.1: **Modelo de usuário e banco de dados** — criar a tabela `users` no Supabase com todos os campos necessários (ver seção 7). Senha nunca armazenada em texto puro; utilizar o mecanismo de hash do Supabase Auth (`argon2` ou equivalente). Garantir que `email` seja único e armazenado sempre em minúsculas.

RF-004.2: **Cadastro de cliente** — criar a rota `/cadastro` com formulário de registro contendo os campos obrigatórios: Nome, E-mail, Telefone e Senha. Validar os campos antes de chamar a API. Ao concluir o cadastro com sucesso, autenticar automaticamente o usuário e redirecioná-lo para a página anterior ou para `/` (preservando o contexto de agendamento se houver dados em `sessionStorage`).

RF-004.3: **Login por e-mail e senha** — criar a rota `/login` com formulário de E-mail e Senha. Validar campos antes de chamar a API. Ao concluir o login com sucesso: armazenar o token JWT em `localStorage` (token persiste ao fechar e reabrir a aba), atualizar o contexto de autenticação global e redirecionar conforme o `redirect` query param (se presente e válido) ou para `/`.

RF-004.4: **Sessão e restauração de autenticação** — ao carregar a aplicação, verificar se existe token válido em `localStorage`. Se existir, restaurar o estado de autenticação sem redirecionar. Se o token estiver expirado ou inválido, limpar o estado e redirecionar para `/login`. O Supabase Auth gerencia a renovação automática do token (refresh token).

RF-004.5: **Guard de rotas** — implementar guards de rota que bloqueiem acesso às rotas privadas conforme o perfil. Rotas públicas: `/`, `/servicos/:id`, `/agendamento`, `/login`, `/cadastro`. Rotas que exigem autenticação: `/meus-agendamentos`. Rotas que exigem `isSystem = true` ou `isMainSystem = true`: `/gestao` e subrotas. Redirecionar usuário sem permissão com mensagem adequada.

RF-004.6: **Interceptor HTTP / cliente Supabase autenticado** — garantir que todas as chamadas à API que exigem autenticação enviem o token JWT no header `Authorization: Bearer <token>`. Usando o Supabase JS client, isso é automático após o login; documentar o padrão e garantir que nenhuma chamada autenticada seja feita sem token.

RF-004.7: **Logout** — ao acionar **`Sair`** (botão no header), invalidar a sessão no Supabase Auth, limpar o token do `localStorage` e do contexto de autenticação, redirecionar para `/login`. O usuário não deve conseguir voltar para rotas privadas pelo botão Voltar do navegador.

RF-004.8: **Recuperação de senha** — oferecer o fluxo de recuperação de senha por e-mail (link mágico ou código via Supabase Auth, que é gratuito e sem burocracia). Criar rota `/esqueci-senha` com campo de e-mail; ao submeter, enviar e-mail de recuperação e exibir mensagem de instrução. Criar rota `/redefinir-senha` para o usuário definir a nova senha após clicar no link recebido. Se o fluxo automático não for viável, o proprietário pode redefinir a senha de um cliente via `Gestão > Clientes` (RF-003).

RF-004.9: **Proteção de exibição de perfil** — ao restaurar ou criar sessão, carregar os campos `isSystem` e `isMainSystem` do usuário autenticado e disponibilizá-los no contexto de autenticação global. Os demais componentes (header, guards, submódulos) consumem esse contexto sem fazer consultas adicionais ao banco para verificar permissões.

## 4. Regras de negócio

RN-004.1: O e-mail é obrigatório, único sem diferenciar maiúsculas de minúsculas e armazenado sempre em minúsculas. Tentativa de cadastro com e-mail já existente retorna erro `email_taken` sem revelar se o e-mail pertence a um cliente, atendente ou proprietário.

RN-004.2: A senha nunca é armazenada, devolvida ou registrada em texto puro. Apenas o hash gerado pelo Supabase Auth existe no banco.

RN-004.3: Somente usuário com `active = true` consegue fazer login. Usuário inativo (`active = false`) recebe a mesma resposta de qualquer credencial inválida, sem revelar o motivo.

RN-004.4: Credencial inválida (e-mail inexistente, senha errada ou usuário inativo) devolve sempre o mesmo status `401`, o mesmo código de erro e a mesma mensagem `"E-mail ou senha inválidos."`, sem revelar se o e-mail existe.

RN-004.5: O token JWT é armazenado em `localStorage` (persiste ao fechar e reabrir a aba; some ao fazer logout explícito). A decisão e seu custo (exposição a XSS) ficam registrados em `docs/decision-log.md`. O Supabase Auth gerencia o refresh token automaticamente.

RN-004.6: O cadastro de cliente define `isSystem = false` e `isMainSystem = false` automaticamente. Nunca é possível para o próprio usuário definir essas flags no cadastro.

RN-004.7: O redirect pós-login é validado no frontend para evitar open redirect: aceitar apenas caminhos relativos do próprio domínio (não aceitar URLs externas).

RN-004.8: O telefone é obrigatório no cadastro de cliente. Formato aceito: numérico com DDD (ex.: `11999999999`); a validação de formato pode ser simples (mínimo 10 dígitos, máximo 11).

RN-004.9: Senhas e hashes nunca aparecem em logs. O evento de login bem-sucedido e de falha são registrados com e-mail mascarado (ex.: `a***@example.com`).

## 5. Fluxo de referência

**Fluxo de cadastro:**

1. Visitante clica em `Entrar` → vai para `/login`.
2. Clica em `Criar conta` → vai para `/cadastro`.
3. Preenche Nome, E-mail, Telefone e Senha e clica em `Criar conta`.
4. Sistema valida os campos → chama Supabase Auth `signUp` → grava campos adicionais em `users`.
5. Em sucesso: autentica automaticamente, restaura dados de agendamento (se houver), redireciona para `/` ou rota de origem.

**Fluxo de login:**

1. Usuário acessa `/login`, preenche E-mail e Senha, clica em `Entrar`.
2. Sistema valida campos → chama Supabase Auth `signInWithPassword`.
3. Em sucesso: armazena token em `localStorage`, carrega perfil (`isSystem`, `isMainSystem`), redireciona conforme `?redirect=` ou para `/`.
4. Em falha: exibe `"E-mail ou senha inválidos."` sem revelar detalhes.

**Fluxo de restauração de sessão:**

1. Usuário reabre o navegador → `localStorage` tem token.
2. App inicializa → Supabase Auth detecta sessão ativa → restaura contexto automaticamente.
3. Se token expirado: Supabase Auth tenta refresh → se falhar, limpa estado e redireciona para `/login`.

**Fluxo de logout:**

1. Usuário clica em `Sair` no header.
2. App chama Supabase Auth `signOut` → token removido do `localStorage` → contexto limpo.
3. Redireciona para `/login`; rotas privadas bloqueadas.

**Fluxo de recuperação de senha:**

1. Usuário acessa `/login` → clica em `Esqueci minha senha` → vai para `/esqueci-senha`.
2. Informa e-mail → sistema chama Supabase Auth `resetPasswordForEmail`.
3. Supabase envia e-mail com link → usuário clica → é levado para `/redefinir-senha?token=...`.
4. Usuário define nova senha → sistema chama Supabase Auth `updateUser` → redireciona para `/login`.

## 6. Contrato da API (Supabase Auth)

| Método | Ação Supabase Auth            | Autenticação | Sucesso                   | Erros                                                        |
| ------ | ----------------------------- | ------------ | ------------------------- | ------------------------------------------------------------ |
| POST   | `auth.signUp`                 | Não          | `200` sessão criada       | `422 email_taken`; `422 validation_error`                    |
| POST   | `auth.signInWithPassword`     | Não          | `200` token JWT + user    | `401 invalid_credentials`                                    |
| POST   | `auth.signOut`                | Bearer       | `204`                     | `401 unauthorized`                                           |
| POST   | `auth.resetPasswordForEmail`  | Não          | `200` e-mail enviado      | `422 email_not_found` (mesmo retorno para evitar enumeração) |
| PUT    | `auth.updateUser`             | Bearer       | `200` senha atualizada    | `401 unauthorized`; `422 validation_error`                   |
| GET    | `auth.getUser` / `getSession` | Bearer       | `200` usuário autenticado | `401 unauthorized`                                           |

> O Supabase Auth gerencia `signUp`, `signIn`, tokens e refresh automaticamente. O campo `users` adicional (telefone, `isSystem`, `isMainSystem`, `blocked`, `active`) é gravado/lido via `rest/v1/users` com políticas RLS adequadas.

```json
// Resposta de login bem-sucedido (via Supabase Auth + perfil do users)
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": "uuid",
    "name": "Ana Silva",
    "email": "ana@example.com",
    "phone": "11999999999",
    "isSystem": false,
    "isMainSystem": false,
    "blocked": false,
    "active": true
  }
}

// Resposta de erro de credencial
{ "error": { "code": "invalid_credentials", "message": "E-mail ou senha inválidos." } }
```

## 7. Modelo de dados

Tabela `users` (perfil estendido — complementa o `auth.users` do Supabase)

| Campo                      | Tipo                     | Regra                                                                                                                   |
| -------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `id`                       | uuid, chave primária     | Referência para `auth.users.id` (FK)                                                                                    |
| `name`                     | texto, 3–100 caracteres  | Nome de exibição obrigatório                                                                                            |
| `email`                    | texto, único, minúsculas | Espelho de `auth.users.email`; usado em queries                                                                         |
| `phone`                    | texto                    | Obrigatório; mínimo 10 dígitos com DDD                                                                                  |
| `isSystem`                 | booleano, padrão `false` | `true` para atendentes e proprietário                                                                                   |
| `isMainSystem`             | booleano, padrão `false` | `true` exclusivamente para o proprietário                                                                               |
| `blocked`                  | booleano, padrão `false` | `true` bloqueia agendamentos do cliente                                                                                 |
| `active`                   | booleano, padrão `true`  | `false` impede login                                                                                                    |
| `photo_url`                | texto, opcional          | URL da foto de perfil no Supabase Storage; `null` por padrão; preenchido via `/meu-perfil` ou `/gestao/perfil` (RF-005) |
| `last_login_at`            | data/hora UTC, opcional  | Atualizado a cada login bem-sucedido                                                                                    |
| `created_at`, `updated_at` | data/hora UTC            | Preenchidos automaticamente                                                                                             |

> A tabela `users` é criada como extensão do `auth.users` do Supabase. O campo `id` em `users` referencia `auth.users.id`. O trigger `on_auth_user_created` (Supabase) deve inserir automaticamente um registro em `users` ao criar um novo usuário via `auth.signUp`.

## 8. Telas e textos

Rotas React: `/login`, `/cadastro`, `/esqueci-senha`, `/redefinir-senha`.

**Tela de Login (`/login`):**

- `<h1>`: "Entrar".
- Campos: `E-mail` (`autocomplete="username"`) e `Senha` (`autocomplete="current-password"`).
- Botão: `Entrar` (durante chamada: `Entrando…`, desabilitado).
- Link: `Criar conta` (vai para `/cadastro`).
- Link: `Esqueci minha senha` (vai para `/esqueci-senha`).
- Mensagens de erro: `"Informe o e-mail."`, `"Informe um e-mail válido."`, `"Informe a senha."`, `"E-mail ou senha inválidos."`, `"Não foi possível conectar ao servidor. Tente novamente."`.

**Tela de Cadastro (`/cadastro`):**

- `<h1>`: "Criar conta".
- Campos: `Nome`, `E-mail` (`autocomplete="email"`), `Telefone` (`autocomplete="tel"`), `Senha` (`autocomplete="new-password"`), `Confirmar Senha`. Foto de perfil **não** é solicitada no cadastro — o campo `photo_url` fica `null` e pode ser preenchido posteriormente via `/meu-perfil` (RF-005).
- Botão: `Criar conta` (durante chamada: `Criando conta…`, desabilitado).
- Link: `Já tenho conta` (vai para `/login`).
- Mensagens de erro: `"Informe o nome."`, `"Informe um e-mail válido."`, `"Informe o telefone."`, `"Informe uma senha."`, `"As senhas não coincidem."`, `"Este e-mail já está cadastrado."`.

**Tela "Esqueci minha senha" (`/esqueci-senha`):**

- `<h1>`: "Recuperar senha".
- Campo: `E-mail`.
- Botão: `Enviar link de recuperação`.
- Mensagem de sucesso: "Se este e-mail estiver cadastrado, você receberá as instruções em breve. Verifique também a caixa de spam."
- Link: `Voltar para o login`.

**Tela "Redefinir senha" (`/redefinir-senha`):**

- `<h1>`: "Definir nova senha".
- Campos: `Nova senha` e `Confirmar nova senha`.
- Botão: `Salvar nova senha`.
- Em sucesso: redireciona para `/login` com mensagem "Senha redefinida com sucesso. Faça login com a nova senha.".

Título do documento: `"Entrar — {Nome do Salão}"`, `"Criar conta — {Nome do Salão}"`, `"Recuperar senha — {Nome do Salão}"`, `"Redefinir senha — {Nome do Salão}"`.

## 9. Acessibilidade

- Todos os campos dos formulários têm `<label>` associado.
- Campos de senha têm botão de visibilidade (`mostrar/ocultar`) com `aria-label` descritivo.
- Mensagens de erro de campo usam `aria-describedby` e `aria-invalid="true"`.
- Resumo de erros no topo do formulário usa `role="alert"` e foco vai para ele ao falhar validação.
- O estado `Entrando…` / `Criando conta…` é anunciado por texto em região `aria-live`, não apenas por indicador visual.
- Botão `Entrar` / `Criar conta` comunica estado desabilitado via `aria-disabled`.
- Fluxos completos (login, cadastro, logout, recuperação) são executáveis apenas com teclado.
- Nenhum erro ou estado é indicado apenas por cor.

## 10. Critérios de aceite

| ID        | Dado / Quando / Então                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-004-01 | **Dado** um novo visitante, **quando** preenche o formulário de cadastro corretamente, **então** é autenticado e redirecionado para `/` (ou rota de origem).                                       |
| CA-004-02 | **Dado** cadastro com e-mail já existente, **quando** tenta criar conta, **então** vê mensagem `"Este e-mail já está cadastrado."` sem revelar o tipo de usuário.                                  |
| CA-004-03 | **Dado** credenciais válidas, **quando** faz login, **então** é autenticado, o token é salvo em `localStorage` e é redirecionado corretamente.                                                     |
| CA-004-04 | **Dado** credenciais inválidas (e-mail inexistente, senha errada ou usuário inativo), **quando** tenta login, **então** vê `"E-mail ou senha inválidos."` nos três casos.                          |
| CA-004-05 | **Dado** sessão válida em `localStorage`, **quando** o usuário fecha e reabre o navegador, **então** continua autenticado sem precisar fazer login novamente.                                      |
| CA-004-06 | **Dado** token expirado ou inválido em `localStorage`, **quando** o usuário acessa o site, **então** é redirecionado para `/login`.                                                                |
| CA-004-07 | **Dado** um usuário autenticado, **quando** clica em `Sair`, **então** token é removido, contexto limpo e é redirecionado para `/login`; `/meus-agendamentos` não abre pelo botão Voltar.          |
| CA-004-08 | **Dado** usuário não autenticado, **quando** tenta acessar `/meus-agendamentos` diretamente, **então** é redirecionado para `/login`.                                                              |
| CA-004-09 | **Dado** cliente comum (`isSystem = false`), **quando** tenta acessar `/gestao`, **então** é redirecionado com mensagem de acesso negado.                                                          |
| CA-004-10 | **Dado** o formulário de login, **quando** enviado sem preencher campos, **então** as mensagens de erro são exibidas e nenhuma chamada à API é feita.                                              |
| CA-004-11 | **Dado** o usuário clica em `Esqueci minha senha` e informa e-mail, **quando** o e-mail existe no sistema, **então** recebe link de recuperação; a mensagem exibida não revela se o e-mail existe. |
| CA-004-12 | **Dado** o link de recuperação recebido, **quando** o usuário define nova senha via `/redefinir-senha`, **então** consegue fazer login com a nova senha.                                           |
| CA-004-13 | **Dado** o formulário de cadastro, **quando** inspecionado com leitor de tela, **então** cada campo tem rótulo e cada mensagem de erro é anunciada e ligada ao campo.                              |
| CA-004-14 | **Dado** o fluxo Login → `/meus-agendamentos` → Logout, **quando** executado só com teclado, **então** é possível concluí-lo sem mouse e sem perder o foco.                                        |

## 11. Testes esperados (mínimo)

- **Frontend (Vitest + Testing Library):**
  - Formulário de login: campos com label; validação antes de chamar a API; mensagem de credencial inválida; redirecionamento após sucesso; estado `Entrando…` desabilitado;
  - Formulário de cadastro: validação de todos os campos; mensagem de e-mail duplicado; redirecionamento após sucesso;
  - Guard de rota: redireciona usuário não autenticado de `/meus-agendamentos`; redireciona cliente de `/gestao`;
  - Logout: limpa token, redireciona para `/login`, rota privada bloqueada;
  - Restauração de sessão: sessão válida restaurada; sessão inválida/expirada redireciona;
  - Título da página correto por rota;
  - Foco no resumo de erros ao falhar validação.
- **Backend (Supabase):** trigger `on_auth_user_created` cria registro em `users` corretamente; RLS impede cliente de alterar `isSystem`/`isMainSystem`.
- **Execução real:** roteiro manual de cadastro → login → navegar para rota privada → logout → tentar acessar rota privada pelo botão Voltar, registrado em `docs/`.

## 12. Notas de implementação (armadilhas conhecidas)

- O Supabase Auth cria o usuário em `auth.users`; os campos adicionais (`name`, `phone`, `isSystem`, etc.) devem ser gravados em `public.users` via trigger `on_auth_user_created` ou após o `signUp` no frontend. Usar trigger é mais seguro (não depende do frontend).
- O `email` em `public.users` deve ser espelhado de `auth.users.email` para facilitar queries; manter sempre em sincronia via trigger.
- A validação de e-mail único no cadastro deve ser tratada pelo banco (constraint UNIQUE), não só pelo frontend. O frontend captura o erro do Supabase e exibe mensagem amigável.
- O redirect pós-login deve ser sanitizado: validar que começa com `/` e não contém `//` ou protocolo (evitar open redirect para URLs externas).
- O Supabase Auth usa `localStorage` por padrão para persistir a sessão; não é necessário código adicional para isso. Documentar a decisão e as implicações de segurança em `docs/decision-log.md`.
- Ao usar `supabase.auth.onAuthStateChange`, o contexto global é atualizado automaticamente em qualquer mudança de sessão (login, logout, refresh). Usar este listener como única fonte de verdade do estado de autenticação.
- O formulário de recuperação de senha deve retornar a mesma mensagem de sucesso independente de o e-mail existir ou não, para evitar enumeração de e-mails.

## 13. Fora de escopo

Login com Google/redes sociais (removido para evitar complexidade/licenças), autenticação por SMS/WhatsApp (custo e burocracia), autenticação de dois fatores (2FA), bloqueio por tentativas de login, correlation ID nas requisições, gestão de múltiplas sessões simultâneas, internacionalização dos textos de erro.

## 14. Definition of Done

- [ ] Tabela `users` criada no Supabase com trigger `on_auth_user_created` funcional.
- [ ] Cadastro de cliente funcional com todos os campos obrigatórios e validações.
- [ ] Login por e-mail e senha funcional; token armazenado em `localStorage`.
- [ ] Sessão restaurada automaticamente ao reabrir o navegador; expiração tratada.
- [ ] Guards de rota protegendo `/meus-agendamentos`, `/gestao` e subrotas.
- [ ] Logout funcional: token removido, rotas privadas bloqueadas.
- [ ] Fluxo de recuperação de senha funcional via e-mail (Supabase Auth gratuito).
- [ ] Perfil (`isSystem`, `isMainSystem`) disponível no contexto global após login.
- [ ] Testes mínimos de frontend passando.
- [ ] Fluxos de login, cadastro e logout executáveis apenas com teclado.
- [ ] Nenhum erro no console do navegador no fluxo principal.
- [ ] `docs/decision-log.md` documenta a escolha de `localStorage` e suas implicações.
