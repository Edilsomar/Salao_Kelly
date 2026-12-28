# RF-005 — Perfil, Notificações e Filtros

| Campo        | Valor                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID           | RF-005                                                                                                                                                                |
| Tipo         | Funcional (próxima versão)                                                                                                                                            |
| Quem executa | Equipe de desenvolvimento                                                                                                                                             |
| Depende de   | RF-001, RF-002, RF-003, RF-004 (todos os módulos da versão atual)                                                                                                     |
| Produto      | Sistema de Agendamento — Salão                                                                                                                                        |
| Entregável   | Perfil do atendente (`/gestao/perfil`), perfil do cliente (`/meu-perfil`) com exclusão de conta, notificações por e-mail via Resend, e filtros em "Meus Agendamentos" |

---

## 1. Objetivo

Expandir o sistema com quatro funcionalidades complementares que aumentam a autonomia dos usuários e a qualidade da comunicação:

1. **Perfil do atendente** — tela autenticada para o atendente editar nome, foto de perfil, telefone e senha, sem depender da proprietária.
2. **Perfil do cliente** — tela autenticada para o cliente editar nome, foto de perfil, telefone e senha, além de poder excluir a própria conta.
3. **Notificações por e-mail** — integração com Resend via Supabase Edge Functions para notificar clientes sobre eventos relevantes de agendamento.
4. **Filtros em "Meus Agendamentos"** — campos de filtro avançados (status, data, serviço, atendente) com requisição ao servidor a cada mudança de filtro.

---

## 2. Histórias de usuário

Como **atendente**, quero editar meu próprio nome, foto, telefone e senha diretamente no sistema, para não precisar solicitar alterações à proprietária.

Como **cliente**, quero editar meus dados pessoais e foto de perfil a qualquer momento, para manter minhas informações atualizadas; e quero poder excluir minha conta caso não queira mais usá-la.

Como **cliente**, quero ser notificado por e-mail quando meu agendamento for aprovado, recusado, concluído ou quando minha conta for bloqueada, para me manter informado sem precisar acessar o sistema constantemente.

Como **cliente**, quero filtrar meu histórico de agendamentos por status, data, serviço e atendente, para encontrar rapidamente um atendimento específico sem rolar listas longas.

---

## 3. Requisitos funcionais

### RF-005.1 — Perfil do Atendente

RF-005.1.1: **Rota e acesso** — criar a rota `/gestao/perfil`, acessível apenas para usuários com `isSystem = true` ou `isMainSystem = true`. Adicionar o item **`Perfil`** ao menu interno da área `/gestao` (visível para todos os `isSystem`).

RF-005.1.2: **Formulário de dados pessoais** — exibir e permitir edição de: Nome, Foto de perfil (upload de imagem com preview e botão para remover), Telefone. O e-mail é exibido apenas para leitura, sem campo de edição. Ao salvar, atualizar os campos em `users` e, se houver nova foto, fazer upload para o Supabase Storage e gravar a URL em `users.photo_url`.

RF-005.1.3: **Seção de alteração de senha** — formulário separado (dentro da mesma página) com três campos: Senha atual, Nova senha e Confirmar nova senha. O sistema deve verificar a senha atual antes de aceitar a nova. O e-mail não é alterável nesta tela.

RF-005.1.4: **Remoção de foto** — botão `Remover foto` disponível quando existe foto cadastrada. Remove o arquivo do Supabase Storage e define `users.photo_url = null`.

---

### RF-005.2 — Perfil do Cliente

RF-005.2.1: **Rota e acesso** — criar a rota `/meu-perfil`, acessível apenas para usuários autenticados com `isSystem = false` e `isMainSystem = false` (clientes). Redirecionar visitantes não autenticados para `/login?redirect=/meu-perfil`.

RF-005.2.2: **Formulário de dados pessoais** — exibir e permitir edição de: Nome, Foto de perfil (upload opcional, com preview e botão para remover), Telefone. O e-mail é exibido apenas para leitura, sem campo de edição. Ao salvar, atualizar os campos em `users` e, se houver nova foto, fazer upload para o Supabase Storage e gravar a URL em `users.photo_url`. A foto de perfil **não é obrigatória**.

RF-005.2.3: **Seção de alteração de senha** — idêntica ao RF-005.1.3: campos Senha atual, Nova senha e Confirmar nova senha. Verificar senha atual antes de aceitar.

RF-005.2.4: **Remoção de foto** — idêntica ao RF-005.1.4.

RF-005.2.5: **Exclusão de conta** — botão **`Excluir minha conta`** (zona de perigo, visualmente separada). Ao clicar, exibe caixa de diálogo de confirmação com aviso claro: _"Ao excluir sua conta, todos os seus agendamentos (incluindo os confirmados) serão permanentemente removidos. Esta ação não pode ser desfeita."_ O cliente deve digitar a própria senha para confirmar. Ao confirmar: todos os agendamentos do cliente são excluídos (hard delete, independentemente do status), a conta é excluída do sistema e o cliente é desconectado e redirecionado para `/`.

---

### RF-005.3 — Notificações por E-mail (Resend)

RF-005.3.1: **Integração Resend** — configurar a integração com o serviço [Resend](https://resend.com) via Supabase Edge Function `send_email_notification`. A API key do Resend é armazenada como segredo do Supabase (`RESEND_API_KEY`). O remetente padrão é o e-mail do salão (ex.: `contato@kellysalao.com.br`).

RF-005.3.2: **Eventos que disparam notificação** — o sistema envia e-mail ao cliente nos seguintes eventos:

| Evento                                 | Gatilho                                                                    | Assunto do e-mail                                 |
| -------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------- |
| Agendamento aprovado                   | Status muda de `Pendente` para `Agendado`                                  | "Seu agendamento foi confirmado! ✅"              |
| Agendamento recusado (todos recusaram) | Status muda para `Não agendado (horário indisponível)` por recusa de todos | "Sua solicitação não pôde ser agendada"           |
| Solicitação expirada                   | Status muda para `Não agendado (horário indisponível)` por expiração       | "Sua solicitação expirou sem confirmação"         |
| Agendamento concluído                  | Status muda de `Agendado` para `Concluído`                                 | "Atendimento concluído — deixe sua avaliação! ⭐" |
| Conta bloqueada                        | Campo `blocked` muda de `false` para `true`                                | "Sua conta foi temporariamente suspensa"          |

RF-005.3.3: **Aviso na interface** — ao criar um agendamento com sucesso (tela de confirmação em `/agendamento`), exibir mensagem informativa: _"Você receberá um e-mail de confirmação assim que seu agendamento for aprovado. Fique de olho na sua caixa de entrada (e na pasta de spam)."_ O mesmo aviso é exibido na tela `/meus-agendamentos` como texto auxiliar discreto no topo.

RF-005.3.4: **Implementação via trigger/webhook** — a Edge Function `send_email_notification` é chamada por um webhook de banco de dados do Supabase que monitora mudanças na tabela `appointments` (campo `status`) e na tabela `users` (campo `blocked`). A função recebe o evento, busca os dados necessários do cliente e do agendamento e envia o e-mail pelo Resend.

---

### RF-005.4 — Filtros em "Meus Agendamentos"

RF-005.4.1: **Painel de filtros** — adicionar à tela `/meus-agendamentos` (RF-002) um painel de filtros expansível com os seguintes campos:

- **Status**: select com as opções `Todos`, `Pendente`, `Agendado`, `Concluído`, `Cancelado`, `Não agendado`.
- **Período**: dois campos de data (`De` e `Até`) para filtrar por intervalo de `scheduled_at`.
- **Serviço**: select populado com todos os serviços cadastrados.
- **Atendente**: select populado com todos os atendentes cadastrados.

RF-005.4.2: **Requisição ao servidor** — cada mudança em qualquer filtro dispara uma nova requisição ao Supabase com os filtros combinados como parâmetros de query. Os filtros são aplicados simultaneamente (AND lógico). Um botão **`Limpar filtros`** redefine todos os campos para o estado padrão (sem filtro) e recarrega a lista completa.

RF-005.4.3: **Estado vazio filtrado** — quando a combinação de filtros não retorna nenhum resultado, exibir mensagem: _"Nenhum agendamento encontrado com os filtros selecionados."_ com botão `Limpar filtros`.

---

## 4. Regras de negócio

RN-005.1: O atendente **não pode alterar o próprio e-mail** via `/gestao/perfil`. O e-mail é exibido para leitura. Qualquer alteração de e-mail requer intervenção direta da equipe de desenvolvimento no banco de dados.

RN-005.2: O cliente **não pode alterar o próprio e-mail** via `/meu-perfil`. O e-mail é exibido para leitura. O risco de duplicidade e o impacto no login justificam essa restrição.

RN-005.3: A alteração de senha (atendente e cliente) exige a senha atual como verificação. O sistema valida a senha atual antes de aceitar a nova. Nova senha deve ter mínimo de 8 caracteres.

RN-005.4: A foto de perfil do cliente e do atendente é **opcional**. Não impede o uso do sistema em nenhuma funcionalidade. O campo `photo_url` é `null` por padrão.

RN-005.5: A foto de perfil tem tamanho máximo de **5 MB** e deve ser do tipo imagem (`image/*`). Validação feita no frontend antes do upload. O bucket do Supabase Storage também é configurado com esse limite.

RN-005.6: **Exclusão de conta pelo próprio cliente** — ao executar a exclusão:

- Todos os agendamentos do cliente são excluídos definitivamente (hard delete), **independentemente do status** (incluindo `Agendado` e `Pendente`).
- Isso difere da exclusão pelo proprietário via Gestão > Clientes, que é **bloqueada** se existir agendamento com status `Agendado` (RN-003.12 permanece inalterado).
- A senha do cliente é exigida para confirmar a exclusão.
- Após a exclusão, o cliente é desconectado e redirecionado para `/`.

RN-005.7: Ao excluir a própria conta, se o cliente tinha agendamentos com status `Agendado`, nenhuma notificação de cancelamento é enviada ao atendente. A remoção dos agendamentos é silenciosa do ponto de vista das notificações.

RN-005.8: As notificações por e-mail são disparadas pelos eventos listados em RF-005.3.2. Erros de envio são registrados em log no Supabase, mas **não bloqueiam** a operação principal (ex.: um agendamento não deixa de ser aprovado se o e-mail falhar).

RN-005.9: Os filtros em "Meus Agendamentos" são combinados com `AND` lógico. Um filtro sem valor selecionado (padrão "Todos") não é aplicado à query.

RN-005.10: A foto de perfil é armazenada no bucket `avatars` do Supabase Storage, com caminho `{user_id}/avatar.{ext}`. O arquivo antigo é sobrescrito (ou excluído antes do novo upload) ao trocar a foto.

---

## 5. Fluxos de referência

**Fluxo de edição de perfil (atendente ou cliente):**

1. Usuário acessa `/gestao/perfil` (atendente) ou `/meu-perfil` (cliente).
2. Visualiza os dados atuais (nome, e-mail somente leitura, telefone, foto).
3. Altera nome e/ou telefone → clica em `Salvar alterações` → sistema chama `PATCH /rpc/update_profile` → exibe confirmação de sucesso.
4. Para foto: seleciona arquivo → preview é exibido → clica em `Salvar alterações` → foto enviada ao Storage → `photo_url` atualizado.

**Fluxo de alteração de senha:**

1. Na mesma tela de perfil, preenche Senha atual, Nova senha e Confirmar nova senha.
2. Clica em `Alterar senha`.
3. Sistema verifica senha atual via `signInWithPassword` → se correta, chama `auth.updateUser({ password: newPassword })`.
4. Em sucesso: exibe mensagem "Senha alterada com sucesso.".
5. Em falha: exibe "Senha atual incorreta." sem revelar mais detalhes.

**Fluxo de exclusão de conta (cliente):**

1. Cliente acessa `/meu-perfil` → clica em `Excluir minha conta`.
2. Caixa de diálogo exibe aviso sobre exclusão permanente de todos os agendamentos.
3. Cliente digita a própria senha e confirma.
4. Sistema verifica senha → chama RPC `delete_own_account`.
5. RPC exclui todos os agendamentos do cliente → exclui o registro em `users` → exclui em `auth.users`.
6. Frontend chama `auth.signOut()` → redireciona para `/` com mensagem "Sua conta foi excluída com sucesso.".

**Fluxo de notificação (aprovação de agendamento):**

1. Atendente aprova agendamento → status muda para `Agendado` em `appointments`.
2. Webhook de banco de dados detecta a mudança → chama Edge Function `send_email_notification`.
3. Edge Function busca dados do cliente e do agendamento → monta e-mail → chama API do Resend.
4. Resend entrega o e-mail ao cliente. Erros são logados sem bloquear o fluxo.

**Fluxo de filtro em "Meus Agendamentos":**

1. Cliente acessa `/meus-agendamentos` → lista carregada normalmente (sem filtros).
2. Cliente expande o painel de filtros → seleciona status "Concluído" e serviço "Corte de cabelo".
3. Sistema dispara nova requisição ao Supabase com os filtros `status=Concluído&service_id=:id`.
4. Lista é atualizada com os resultados filtrados.
5. Cliente clica em `Limpar filtros` → lista volta ao estado original completo.

---

## 6. Contrato da API (Supabase)

| Método | Rota / RPC                                                    | Autenticação             | Sucesso                                  | Erros                                           |
| ------ | ------------------------------------------------------------- | ------------------------ | ---------------------------------------- | ----------------------------------------------- |
| GET    | `/rest/v1/users?id=eq.:id`                                    | Bearer (próprio usuário) | `200` dados do perfil                    | `401`; `403`                                    |
| PATCH  | `/rest/v1/users?id=eq.:id`                                    | Bearer (próprio usuário) | `200` perfil atualizado                  | `401`; `403`; `422 validation_error`            |
| POST   | `auth.signInWithPassword`                                     | Não                      | `200` (usado para verificar senha atual) | `401 invalid_credentials`                       |
| PUT    | `auth.updateUser`                                             | Bearer                   | `200` senha alterada                     | `401`; `422 validation_error`                   |
| POST   | Storage `avatars/{user_id}/avatar.{ext}`                      | Bearer (próprio usuário) | `200` URL da foto                        | `401`; `413 file_too_large`; `422 invalid_type` |
| DELETE | Storage `avatars/{user_id}/avatar.{ext}`                      | Bearer (próprio usuário) | `204`                                    | `401`; `404`                                    |
| POST   | `/rpc/delete_own_account`                                     | Bearer (cliente)         | `200` conta excluída                     | `401`; `403`; `422 wrong_password`              |
| GET    | `/rest/v1/appointments?user_id=eq.:id` (+ filtros opcionais)  | Bearer (cliente)         | `200` lista de agendamentos              | `401`; `403`                                    |
| POST   | Edge Function `send_email_notification` (via webhook interno) | Service Role             | `200` e-mail enfileirado                 | `500` (logado, não bloqueia fluxo principal)    |

> **Filtros de agendamentos (RF-005.4):** os parâmetros opcionais são adicionados à query REST do Supabase: `status=eq.:status`, `scheduled_at=gte.:startDate`, `scheduled_at=lte.:endDate`, `service_id=eq.:serviceId`, `attendant_id=eq.:attendantId`. Filtros não selecionados são omitidos da query.

> **Verificação de senha atual:** a estratégia recomendada é chamar `auth.signInWithPassword` com o e-mail e a senha atual antes de chamar `auth.updateUser`. Se `signInWithPassword` retornar erro, a senha atual está incorreta e a alteração é bloqueada.

---

## 7. Modelo de dados (delta — alterações em relação aos RFs anteriores)

### Campo adicionado à tabela `users`

| Campo       | Tipo            | Regra                                                                |
| ----------- | --------------- | -------------------------------------------------------------------- |
| `photo_url` | texto, opcional | URL pública da foto de perfil no Supabase Storage; `null` por padrão |

> Este campo se aplica a todos os tipos de usuário (clientes, atendentes, proprietária). Nenhum formulário de **cadastro** exige foto — o campo é preenchido exclusivamente pela tela de perfil.

### RPC `delete_own_account`

Executado no contexto do cliente autenticado:

1. `DELETE FROM appointments WHERE user_id = auth.uid()` — exclui todos os agendamentos do cliente (qualquer status).
2. `DELETE FROM users WHERE id = auth.uid()` — exclui o registro público.
3. `DELETE FROM auth.users WHERE id = auth.uid()` — exclui a conta de autenticação (via `auth.admin.deleteUser` na Edge Function ou via RPC com privilégio de serviço).

> **RLS:** a política de exclusão em `appointments` para o próprio usuário deve ser criada explicitamente, pois a regra atual (RF-002) permite apenas cancelamento (mudança de status), não exclusão direta.

---

## 8. Telas e textos

Novas rotas React: `/gestao/perfil`, `/meu-perfil`.

**Tela Perfil do Atendente (`/gestao/perfil`):**

- `<h1>`: "Meu Perfil".
- **Seção Dados Pessoais:**
  - Avatar circular com preview da foto atual (ou placeholder genérico se `photo_url = null`).
  - Botão `Alterar foto` (abre seletor de arquivo `accept="image/*"`).
  - Botão `Remover foto` (visível apenas se `photo_url ≠ null`).
  - Campo `Nome` (obrigatório).
  - Campo `E-mail` (somente leitura, sem borda de input ativo, label "E-mail (não editável)").
  - Campo `Telefone`.
  - Botão `Salvar alterações` (durante chamada: `Salvando…`, desabilitado).
- **Seção Alterar Senha** (separada por divisor visual):
  - `<h2>`: "Alterar senha".
  - Campo `Senha atual`.
  - Campo `Nova senha`.
  - Campo `Confirmar nova senha`.
  - Botão `Alterar senha`.
- Mensagens de sucesso: `"Dados atualizados com sucesso."`, `"Senha alterada com sucesso."`.
- Mensagens de erro: `"Informe o nome."`, `"Informe o telefone."`, `"Senha atual incorreta."`, `"As senhas não coincidem."`, `"A nova senha deve ter no mínimo 8 caracteres."`, `"Arquivo muito grande. O tamanho máximo é 5 MB."`, `"Formato de arquivo não suportado. Envie uma imagem."`.

**Tela Perfil do Cliente (`/meu-perfil`):**

- `<h1>`: "Meu Perfil".
- **Seção Dados Pessoais:** idêntica à do atendente (mesmos campos e comportamentos).
- **Seção Alterar Senha:** idêntica à do atendente.
- **Seção Excluir Conta** (separada por divisor, estilo "zona de perigo" com borda ou fundo vermelho sutil):
  - `<h2>`: "Excluir conta".
  - Texto explicativo: _"Ao excluir sua conta, todos os seus dados e agendamentos serão removidos permanentemente. Esta ação não pode ser desfeita."_
  - Botão `Excluir minha conta` (cor destrutiva).
- **Caixa de diálogo de confirmação de exclusão:**
  - Título: "Tem certeza?".
  - Texto: _"Ao excluir sua conta, todos os seus agendamentos (incluindo os confirmados) serão permanentemente removidos. Esta ação não pode ser desfeita."_
  - Campo `Confirme sua senha` (obrigatório para habilitar o botão de confirmar).
  - Botões: `Cancelar` e `Excluir minha conta` (destrutivo, desabilitado até senha preenchida).
- Mensagem após exclusão bem-sucedida: exibida na tela `/` como toast ou banner: `"Sua conta foi excluída com sucesso."`.

**Aviso de notificação por e-mail (tela `/agendamento` — confirmação):**

- Texto auxiliar após agendamento enviado: _"Você receberá um e-mail de confirmação assim que seu agendamento for aprovado. Fique de olho na sua caixa de entrada (e na pasta de spam)."_

**Aviso de notificação por e-mail (tela `/meus-agendamentos`):**

- Texto auxiliar discreto no topo da lista: _"Você será notificado por e-mail sobre alterações nos seus agendamentos."_

**Painel de filtros (`/meus-agendamentos`):**

- Botão `Filtrar` ou ícone de funil para expandir/recolher o painel.
- Campos: `Status` (select), `De` (date input), `Até` (date input), `Serviço` (select), `Atendente` (select).
- Botão `Limpar filtros` (exibido apenas quando ao menos um filtro está ativo).

**Adição ao menu interno de `/gestao`:**

- Novo item: `Perfil` (acessível para todos os `isSystem`).

Título do documento: `"Meu Perfil — {Nome do Salão}"` (para ambas as rotas).

---

## 9. Acessibilidade

- O avatar/foto de perfil tem `alt` descritivo: `"Foto de perfil de {nome}"` ou `"Sem foto de perfil"`.
- Botões `Alterar foto` e `Remover foto` têm `aria-label` descritivo.
- O campo de e-mail somente leitura usa `aria-readonly="true"` e label explícito indicando que não é editável.
- A caixa de diálogo de exclusão de conta é `role="dialog"` com `aria-modal="true"` e foco preso dentro.
- O botão destrutivo `Excluir minha conta` no diálogo comunica seu estado desabilitado via `aria-disabled` enquanto a senha não está preenchida.
- Mensagens de sucesso e erro usam `role="alert"` ou `aria-live="polite"` conforme a urgência.
- O painel de filtros é expansível via teclado; cada campo de filtro tem `<label>` associado.
- Nenhum estado é indicado apenas por cor (incluindo a "zona de perigo" da exclusão de conta).
- Os fluxos de edição de perfil, alteração de senha e uso dos filtros são executáveis apenas com teclado.

---

## 10. Critérios de aceite

| ID        | Dado / Quando / Então                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-005-01 | **Dado** um atendente autenticado, **quando** acessa `/gestao/perfil`, **então** vê seus dados atuais com e-mail em modo somente leitura e pode editar nome, telefone e foto.                                               |
| CA-005-02 | **Dado** o atendente edita nome e telefone e clica em `Salvar alterações`, **quando** a chamada tem sucesso, **então** os dados são atualizados e uma mensagem de confirmação é exibida.                                    |
| CA-005-03 | **Dado** o atendente faz upload de uma foto válida (≤ 5 MB, formato imagem), **quando** salva, **então** a foto aparece no avatar e `photo_url` é atualizado no banco.                                                      |
| CA-005-04 | **Dado** o atendente tenta fazer upload de arquivo > 5 MB ou não-imagem, **quando** seleciona o arquivo, **então** o sistema bloqueia antes do upload com mensagem de erro adequada.                                        |
| CA-005-05 | **Dado** o atendente preenche a senha atual correta, nova senha e confirmação iguais, **quando** clica em `Alterar senha`, **então** a senha é alterada e uma mensagem de sucesso é exibida.                                |
| CA-005-06 | **Dado** o atendente preenche a senha atual **incorreta**, **quando** clica em `Alterar senha`, **então** vê a mensagem `"Senha atual incorreta."` e a senha não é alterada.                                                |
| CA-005-07 | **Dado** um cliente autenticado, **quando** acessa `/meu-perfil`, **então** pode editar nome, foto e telefone, e vê o e-mail apenas para leitura.                                                                           |
| CA-005-08 | **Dado** o cliente acessa `/meu-perfil` sem estar autenticado, **quando** tenta acessar a rota diretamente, **então** é redirecionado para `/login?redirect=/meu-perfil`.                                                   |
| CA-005-09 | **Dado** o cliente clica em `Excluir minha conta` e preenche a senha correta, **quando** confirma, **então** todos os seus agendamentos (qualquer status) são excluídos, a conta é removida e ele é redirecionado para `/`. |
| CA-005-10 | **Dado** o cliente tem agendamentos com status `Agendado`, **quando** exclui a própria conta, **então** esses agendamentos são excluídos junto (sem bloqueio — diferente da exclusão pelo proprietário).                    |
| CA-005-11 | **Dado** o cliente preenche senha incorreta no diálogo de exclusão, **quando** tenta confirmar, **então** vê mensagem de erro e a conta não é excluída.                                                                     |
| CA-005-12 | **Dado** um agendamento é aprovado (status muda para `Agendado`), **quando** o webhook dispara, **então** o cliente recebe e-mail com assunto "Seu agendamento foi confirmado! ✅".                                         |
| CA-005-13 | **Dado** um agendamento é concluído (status `Concluído`), **quando** o webhook dispara, **então** o cliente recebe e-mail convidando para avaliação.                                                                        |
| CA-005-14 | **Dado** um cliente é bloqueado (`blocked = true`), **quando** o webhook dispara, **então** o cliente recebe e-mail com assunto "Sua conta foi temporariamente suspensa".                                                   |
| CA-005-15 | **Dado** o envio de e-mail falha (Resend indisponível), **quando** o erro ocorre, **então** o agendamento é aprovado normalmente e o erro é registrado em log, sem mensagem de falha para o usuário.                        |
| CA-005-16 | **Dado** o cliente acessa `/meus-agendamentos` e aplica filtro por status "Agendado" e atendente "Maria", **quando** a requisição retorna, **então** a lista exibe apenas agendamentos que atendem aos dois critérios.      |
| CA-005-17 | **Dado** nenhum agendamento corresponde aos filtros selecionados, **quando** a lista é atualizada, **então** exibe a mensagem "Nenhum agendamento encontrado com os filtros selecionados." com botão `Limpar filtros`.      |
| CA-005-18 | **Dado** o cliente clica em `Limpar filtros`, **quando** o botão é acionado, **então** todos os filtros são zerados e a lista completa é recarregada.                                                                       |
| CA-005-19 | **Dado** o atendente clica em `Remover foto` na tela de perfil, **quando** a ação é confirmada, **então** o arquivo é removido do Storage, `photo_url` fica `null` e o placeholder genérico é exibido.                      |
| CA-005-20 | **Dado** um cliente comum (`isSystem = false`) tenta acessar `/gestao/perfil`, **quando** a rota é acessada, **então** é redirecionado (guard de rota bloqueia acesso).                                                     |

---

## 11. Testes esperados (mínimo)

- **Frontend (Vitest + Testing Library):**
  - Tela de perfil: campos com label; e-mail renderizado como somente leitura; botão `Salvar alterações` desabilitado durante chamada;
  - Formulário de dados pessoais: validação de nome obrigatório; validação de telefone;
  - Upload de foto: arquivo > 5 MB bloqueado antes do upload; arquivo não-imagem bloqueado; preview exibido após seleção;
  - Alteração de senha: campos de senha com toggle de visibilidade; mensagem "As senhas não coincidem." quando confirmação diverge; mensagem "Senha atual incorreta." ao falhar;
  - Exclusão de conta: diálogo exibido ao clicar em `Excluir minha conta`; botão de confirmar desabilitado até senha preenchida; redirecionamento para `/` após exclusão bem-sucedida;
  - Filtros: cada mudança de filtro dispara nova requisição; `Limpar filtros` restaura estado original; mensagem de estado vazio exibida corretamente;
  - Guard de rota: cliente não acessa `/gestao/perfil`; atendente não acessa `/meu-perfil`.
- **Backend (Supabase):**
  - RLS: usuário só acessa e edita o próprio registro em `users`; não consegue editar `isSystem`, `isMainSystem`, `email`, `blocked`;
  - RPC `delete_own_account`: exclui todos os agendamentos do cliente e a conta; falha com senha incorreta;
  - Bucket `avatars`: limite de 5 MB configurado; acesso restrito ao próprio usuário;
  - Edge Function `send_email_notification`: dispara para cada evento mapeado; não bloqueia o fluxo principal em caso de falha.
- **Execução real:** roteiro manual de edição de perfil → upload de foto → alteração de senha → aplicar filtros → excluir conta, registrado em `docs/`.

---

## 12. Notas de implementação (armadilhas conhecidas)

- **Verificação de senha atual:** o Supabase Auth `updateUser` não verifica a senha antiga por padrão. A estratégia recomendada é chamar `signInWithPassword(email, oldPassword)` antes de `updateUser`. Se falhar, exibir "Senha atual incorreta." sem chamar `updateUser`. Isso gera um evento de login no log do Supabase, o que é aceitável.
- **Upload de foto de perfil:** ao trocar a foto, excluir o arquivo antigo do Storage antes de fazer o novo upload para evitar acúmulo de arquivos órfãos. Usar o mesmo caminho `{user_id}/avatar.{ext}` simplifica isso (sobrescreve automaticamente se a extensão for a mesma; se a extensão mudar, excluir o anterior explicitamente).
- **RPC `delete_own_account`:** como envolve excluir de `auth.users` (que requer privilégio de admin), implementar como Supabase Edge Function com a service role key, não como RPC SQL direto do cliente. O frontend chama a Edge Function via `supabase.functions.invoke`.
- **Webhook para notificações:** o webhook de banco de dados do Supabase precisa de um endpoint HTTPS para receber o evento. Usar a própria Edge Function `send_email_notification` como destino do webhook. Configurar o webhook no painel do Supabase para monitorar `UPDATE` em `appointments.status` e `users.blocked`.
- **Resend e spam:** como o plano gratuito do Resend envia a partir de um domínio verificado, configurar o registro SPF/DKIM do e-mail do salão para reduzir chance de cair em spam. Instruir o cliente a avisar os clientes do salão para adicionarem o e-mail à lista de contatos.
- **Filtros em "Meus Agendamentos":** o filtro por período usa `scheduled_at >= startDate AND scheduled_at <= endDate`. Garantir que o campo `Até` inclua o dia inteiro (ex.: `endDate = endDate + 23:59:59` ou `endDate < endDate + 1 dia`).
- **RLS para exclusão de agendamentos:** a política RLS atual em `appointments` provavelmente permite apenas `SELECT` e `UPDATE` (cancelamento) para o próprio cliente. Adicionar política `DELETE` para `auth.uid() = user_id` exclusivamente para suportar a exclusão de conta.
- **Foto de perfil no contexto global:** após salvar uma nova foto, atualizar o contexto de autenticação global para refletir o novo `photo_url` imediatamente sem precisar recarregar a página.

---

## 13. Fora de escopo

Edição de e-mail pelo próprio usuário (atendente ou cliente), notificações por WhatsApp (previsto como evolução futura), notificações push/browser, histórico de alterações de perfil, foto de perfil obrigatória no cadastro, paginação na tela de Meus Agendamentos (mantido como carregamento completo), preferências de notificação por canal (opt-in/opt-out), templates de e-mail com HTML elaborado (texto simples é suficiente para começar).

---

## 14. Definition of Done

- [ ] Rota `/gestao/perfil` criada e protegida; item `Perfil` adicionado ao menu interno de `/gestao`.
- [ ] Formulário de dados pessoais do atendente funcional: edição de nome, telefone e foto; e-mail somente leitura.
- [ ] Upload e remoção de foto de perfil funcional para atendente; limite de 5 MB validado.
- [ ] Alteração de senha do atendente funcional com verificação de senha atual.
- [ ] Rota `/meu-perfil` criada e protegida para clientes; guard redireciona para `/login` se não autenticado.
- [ ] Formulário de dados pessoais do cliente funcional: edição de nome, telefone e foto (opcional); e-mail somente leitura.
- [ ] Upload e remoção de foto de perfil funcional para cliente.
- [ ] Alteração de senha do cliente funcional com verificação de senha atual.
- [ ] Exclusão de conta pelo cliente funcional: confirmação com senha, exclusão de todos os agendamentos, remoção da conta, redirecionamento para `/`.
- [ ] Campo `photo_url` adicionado à tabela `users`; RFs anteriores (RF-003, RF-004) atualizados com o novo campo.
- [ ] Edge Function `send_email_notification` criada e configurada com API key do Resend.
- [ ] Webhooks de banco de dados configurados para os 5 eventos de notificação.
- [ ] Aviso de notificação por e-mail exibido na confirmação de agendamento e no topo de `/meus-agendamentos`.
- [ ] Painel de filtros em `/meus-agendamentos` funcional com os 4 filtros simultâneos e nova requisição por mudança.
- [ ] Botão `Limpar filtros` e mensagem de estado vazio filtrado funcionais.
- [ ] Testes mínimos de frontend passando.
- [ ] RLS validada: usuário só edita o próprio perfil; `delete_own_account` exclui apenas os dados do próprio usuário.
- [ ] Nenhum erro no console do navegador nos fluxos principais.
