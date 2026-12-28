# RF-003 — Gestão (Área Administrativa)

| Campo        | Valor                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID           | RF-003                                                                                                                                                                                    |
| Tipo         | Funcional                                                                                                                                                                                 |
| Quem executa | Equipe de desenvolvimento                                                                                                                                                                 |
| Depende de   | RF-001 (catálogo de serviços), RF-002 (agendamentos), RF-004 (autenticação e flags `isSystem`/`isMainSystem`)                                                                             |
| Produto      | Sistema de Agendamento — Salão                                                                                                                                                            |
| Entregável   | Área administrativa com submódulos: Serviços, Agendamentos, Expediente (todos os `isSystem`), Clientes e Funcionários (exclusivos para `isMainSystem`), com controle de acesso por perfil |

## 1. Objetivo

Oferecer aos atendentes e ao proprietário do salão uma área administrativa centralizada para gerenciar serviços, agendamentos e expediente. O proprietário (`isMainSystem = true`) tem acesso adicional a dois submódulos exclusivos: `Clientes` (bloquear, editar, excluir) e `Funcionários` (criar, editar, excluir contas de atendentes). Esta área nunca é acessível para clientes comuns.

## 2. História de usuário

Como atendente, quero gerenciar meus próprios agendamentos, aceitar/recusar solicitações, criar agendamentos manuais e configurar minha disponibilidade, para que a agenda do salão funcione de forma organizada. Como proprietário, quero, além de tudo isso, administrar todos os agendamentos, gerenciar a base de clientes e controlar as contas dos funcionários.

## 3. Requisitos funcionais

Cada linha abaixo é uma entrega independente, revisável e testável, na ordem em que deve ser construída.

RF-003.1: **Rota e navegação da Gestão** — criar a rota `/gestao` acessível apenas para usuários com `isSystem = true` ou `isMainSystem = true`. Usuários sem permissão são redirecionados para `/` com mensagem de acesso negado. A rota exibe um menu interno (tabs ou sidebar) com os submódulos disponíveis para o perfil do usuário autenticado.

RF-003.2: **Submódulo Serviços — listagem** — exibir os serviços cadastrados em cards com nome, status (badge), preço e duração. Botão **`Novo serviço`** (abre formulário em branco). Botão **`Editar`** em cada card (abre formulário já preenchido). Botão **`Excluir`** em cada card com caixa de diálogo de confirmação obrigatória antes de excluir; a exclusão só é permitida se o serviço **não tiver agendamentos com status `Agendado`** — se tiver, exibir mensagem de bloqueio orientando a inativar o serviço primeiro. Submódulo acessível para `isSystem = true` e `isMainSystem = true`.

RF-003.3: **Submódulo Serviços — formulário (criar/editar)** — formulário com campos: Nome, Descrição, Valor, Duração (minutos), Status (`Disponível` / `Indisponível`), seleção de Atendentes habilitados (multi-select ou lista de checkboxes), upload de fotos (máximo 3, armazenadas no Supabase Storage). Cada foto exibida no formulário deve ter botão **`X`** para remoção individual. Validar que não ultrapasse 3 fotos antes do envio.

RF-003.4: **Submódulo Agendamentos — visualização** — exibir agendamentos com alternância de formato: lista ou tabela (escolha do usuário). Colunas/campos: nome do cliente, telefone, serviço, data, horário, valor, atendente e status. Atendente (`isSystem = true`, `isMainSystem = false`) vê apenas os seus próprios agendamentos e as solicitações `Pendente` abertas para "Todos os atendentes" (apenas dos serviços que ele realiza e horários em que está livre), ordenadas da **mais antiga para a mais recente** para facilitar o atendimento por ordem de chegada. Proprietário (`isMainSystem = true`) vê agendamentos de todos os atendentes e pode filtrar por atendente, data e status. Nenhuma das listagens tem paginação na versão atual (carregamento completo).

RF-003.5: **Submódulo Agendamentos — ações** — para cada agendamento, permitir as ações conforme o status:

- **Aprovar/Aceitar** solicitação `Pendente` → status muda para `Agendado`, vincula ao atendente que aceitou;
- **Recusar** solicitação `Pendente` → a recusa é **individual**: a solicitação some apenas da visão do atendente que recusou e continua visível para os demais atendentes aptos. O cliente **não** é notificado pela recusa individual de um atendente. Se **todos** os atendentes recusarem, aí sim o status muda para `Não agendado (horário indisponível)` e o cliente é notificado;
- **Expiração automática**: quando a data e horário da solicitação `Pendente` para "Todos os atendentes" são ultrapassados sem nenhum aceite, um job/trigger muda automaticamente o status para `Não agendado (horário indisponível)` e notifica o cliente com mensagem pedindo para tentar novamente ou entrar em contato com o salão;
- **Cancelar** agendamento `Pendente` ou `Agendado` → disponível **apenas para o proprietário** (`isMainSystem = true`) em nome de qualquer cliente, seguindo a mesma regra de 1 hora de antecedência;
- **Marcar como `Concluído`** → habilita avaliação e popup de agradecimento para o cliente.

RF-003.6: **Submódulo Agendamentos — agendamento manual ("fantasma")** — botão **`Novo agendamento manual`** que abre formulário com campos: Nome da pessoa, Serviço, Atendente (obrigatório), Data, Horário e Valor. O campo Atendente é obrigatório: quando o atendente cria, é vinculado a ele mesmo automaticamente; quando o proprietário cria, pode selecionar qualquer atendente. O proprietário também pode editar um agendamento fantasma existente para reatribuí-lo a outro atendente. Não cria conta de usuário; serve apenas para registrar e bloquear o horário na agenda. O agendamento é gravado com `is_ghost = true` e `attendant_id` preenchido obrigatoriamente. Não aparece em nenhuma lista de cliente.

RF-003.7: **Submódulo Expediente** — aba para gerenciar a disponibilidade dos atendentes por dia. O **atendente** gerencia apenas o próprio expediente. O **proprietário** pode visualizar e editar o expediente de **qualquer atendente**, incluindo alterar o status de disponibilidade de um dia sem que o atendente precise fazer isso. Para cada atendente, por cada dia da semana, configurar: se está presente/disponível naquele dia (`is_available`); horário de início e fim do expediente; horário de início e fim da pausa/almoço (`break_start`/`break_end`). Dados salvos em `attendant_schedules`. O campo `is_available = false` **remove toda a disponibilidade do atendente naquele dia** — nenhum slot é gerado. O horário de almoço (`break_start`/`break_end`) é uma **preferência informativa (soft)**: o cálculo de slots **não bloqueia automaticamente** o período do almoço; clientes ainda podem agendar durante esse horário. Se o atendente quiser recusar um agendamento que invade seu almoço, deve usar a ação `Recusar` em Gestão > Agendamentos — e não marcar `is_available = false` para o dia todo. Essas configurações são a base para o cálculo de slots disponíveis (RF-002).

RF-003.8: **Submódulo Clientes** _(exclusivo `isMainSystem = true`)_ — listar todos os clientes cadastrados (`isSystem = false`, `isMainSystem = false`). Ações por cliente: **Editar** dados (nome, telefone, e-mail, e redefinição de senha); **Bloquear / Desbloquear** (campo `blocked`); **Excluir** (com caixa de diálogo de confirmação obrigatória antes de excluir). A exclusão é bloqueada se o cliente tiver agendamentos com status `Agendado`; nesses casos, exibir mensagem de bloqueio. Clientes com apenas agendamentos `Pendente` ou `Concluído` podem ser excluídos. A exclusão é **definitiva (hard delete)** — não há recuperação; novo cadastro será necessário. Registros históricos de agendamentos vinculados permanecem no banco com `user_id = NULL` e podem ser excluídos manualmente pelo proprietário.

RF-003.9: **Submódulo Funcionários** _(exclusivo `isMainSystem = true`)_ — listar todos os funcionários (`isSystem = true`). Botão **`Novo funcionário`** abre formulário para criar conta de atendente. Botão **`Editar`** em cada item abre formulário já preenchido. Botão **`Excluir`** com caixa de diálogo de confirmação obrigatória antes de excluir.

RF-003.10: **Formulário de funcionário** _(exclusivo `isMainSystem = true`)_ — campos: Nome, E-mail, Senha (criada pelo proprietário), Telefone. Cargo padrão: `Atendente` (fixo nesta versão). Ao criar, o funcionário pode acessar o sistema com as credenciais definidas pelo proprietário.

## 4. Regras de negócio

RN-003.1: O item `Gestão` no menu (RF-001) é exibido exclusivamente para usuários com `isSystem = true` ou `isMainSystem = true`. O guard de rota verifica as flags antes de renderizar qualquer conteúdo da área.

RN-003.2: O submódulo `Clientes` é renderizado e acessível **somente** para `isMainSystem = true`. Tentativa de acesso direto pela URL por `isSystem = true` resulta em redirecionamento com mensagem de acesso negado.

RN-003.3: O submódulo `Funcionários` é renderizado e acessível **somente** para `isMainSystem = true`, com a mesma proteção do item anterior.

RN-003.4: Cada atendente (`isSystem = true`) possui agenda própria e independente. Um horário ocupado na agenda de um atendente não bloqueia o mesmo horário em outro atendente.

RN-003.5: O agendamento manual ("fantasma") bloqueia o horário na agenda do atendente da mesma forma que um agendamento normal, garantindo que aquele slot não apareça como disponível para clientes.

RN-003.6: Um serviço pode ter no máximo **3 fotos**. Ao tentar adicionar uma quarta foto no formulário, o sistema deve bloquear e informar o limite. Ao remover uma foto (botão `X`), a remoção do arquivo do Supabase Storage ocorre imediatamente ou na próxima vez que o formulário for salvo (definir e documentar o comportamento).

RN-003.7: A exclusão de um **funcionário** é irreversível. Requer confirmação em caixa de diálogo antes de executar. Excluir um funcionário não apaga os agendamentos históricos vinculados a ele (`attendant_id` vira `NULL`, `ON DELETE SET NULL`).

RN-003.11: A exclusão de um **serviço** é bloqueada se existir qualquer agendamento com status `Agendado` vinculado a ele. Se bloqueada, o sistema exibe mensagem orientando a inativar o serviço (status `Indisponível`) para evitar novos agendamentos antes de excluir.

RN-003.12: A exclusão de um **cliente** é bloqueada se ele tiver agendamentos com status `Agendado`. Pode ser excluído se tiver apenas agendamentos `Pendente` ou `Concluído`. A exclusão é definitiva (hard delete); registros históricos de agendamentos ficam com `user_id = NULL` e podem ser excluídos manualmente.

RN-003.13: O proprietário (`isMainSystem = true`) pode editar o expediente de **qualquer atendente** via Gestão > Expediente, sem precisar que o atendente o faça. O atendente edita apenas o próprio expediente.

RN-003.14: O proprietário pode cancelar agendamentos `Pendente` ou `Agendado` de qualquer cliente via Gestão > Agendamentos, seguindo a mesma regra de 1 hora de antecedência para agendamentos `Agendado`. Para agendamentos `Pendente`, o cancelamento pelo proprietário pode ser feito a qualquer momento.

RN-003.15: O tamanho máximo por arquivo de foto de serviço é **5 MB**. O sistema valida no frontend antes do upload e rejeita arquivos maiores com mensagem adequada. O bucket do Supabase Storage também é configurado com esse limite.

RN-003.8: Ao criar um funcionário, o proprietário define a senha inicial. O funcionário pode alterar a própria senha após o primeiro login (fluxo previsto em RF-004).

RN-003.9: O proprietário (`isMainSystem = true`) pode filtrar agendamentos por atendente, data e/ou status. Os próprios agendamentos do proprietário também aparecem na visão geral (caso ele também atenda).

RN-003.10: O status de um agendamento manual ("fantasma") não passa por `Pendente`/`Agendado` pelo cliente; é criado diretamente como `Agendado` pelo atendente ou proprietário que o criou.

## 5. Fluxo de referência

**Fluxo de criação de serviço:**

1. Atendente/proprietário acessa `Gestão > Serviços`.
2. Clica em `Novo serviço` → preenche nome, descrição, valor, duração, status, atendentes habilitados e fotos (até 3).
3. Salva → serviço aparece no catálogo público (RF-001) e no select de agendamento (RF-002).

**Fluxo de aceitação de agendamento:**

1. Atendente acessa `Gestão > Agendamentos`.
2. Vê solicitação `Pendente` (própria ou de "Todos os atendentes").
3. Clica em `Aprovar` → status muda para `Agendado`, atendente é vinculado.

**Fluxo de agendamento manual:**

1. Atendente/proprietário clica em `Novo agendamento manual`.
2. Preenche nome da pessoa, serviço, data, horário e valor.
3. Salva → horário fica bloqueado na agenda; nenhum usuário é criado.

**Fluxo de bloqueio de cliente:**

1. Proprietário acessa `Gestão > Clientes`.
2. Localiza o cliente e clica em `Bloquear`.
3. Cliente fica com `blocked = true` e não consegue mais agendar (RF-002).

**Fluxo de criação de funcionário:**

1. Proprietário acessa `Gestão > Funcionários`.
2. Clica em `Novo funcionário` → preenche nome, e-mail, senha, telefone.
3. Salva → funcionário pode acessar o sistema com as credenciais criadas.

## 6. Contrato da API (Supabase)

| Método | Rota / RPC                                   | Autenticação          | Sucesso                     | Erros                                            |
| ------ | -------------------------------------------- | --------------------- | --------------------------- | ------------------------------------------------ |
| GET    | `/rest/v1/services`                          | Bearer (isSystem)     | `200` lista de serviços     | `401`; `403`                                     |
| POST   | `/rest/v1/services`                          | Bearer (isSystem)     | `201` serviço criado        | `401`; `403`; `422 validation_error`             |
| PATCH  | `/rest/v1/services?id=eq.:id`                | Bearer (isSystem)     | `200` serviço atualizado    | `401`; `403`; `422`                              |
| DELETE | `/rpc/delete_service`                        | Bearer (isSystem)     | `204` serviço excluído      | `401`; `403`; `409 has_scheduled_appointments`   |
| GET    | `/rest/v1/appointments` (filtros)            | Bearer (isSystem)     | `200` agendamentos          | `401`; `403`                                     |
| PATCH  | `/rpc/update_appointment_status`             | Bearer (isSystem)     | `200` status atualizado     | `401`; `403`; `422`                              |
| PATCH  | `/rpc/cancel_appointment_owner`              | Bearer (isMainSystem) | `200` cancelado             | `401`; `403`; `422 cancellation_deadline_passed` |
| POST   | `/rpc/create_ghost_appointment`              | Bearer (isSystem)     | `200` agendamento criado    | `401`; `403`; `409 slot_unavailable`             |
| GET    | `/rest/v1/attendant_schedules`               | Bearer (isSystem)     | `200` expediente            | `401`; `403`                                     |
| PUT    | `/rest/v1/attendant_schedules?attendant_id=` | Bearer (isSystem)     | `200` expediente salvo      | `401`; `403`; `422`                              |
| GET    | `/rest/v1/users?isSystem=eq.false`           | Bearer (isMainSystem) | `200` lista de clientes     | `401`; `403`                                     |
| PATCH  | `/rest/v1/users?id=eq.:id`                   | Bearer (isMainSystem) | `200` cliente atualizado    | `401`; `403`; `422`                              |
| DELETE | `/rest/v1/users?id=eq.:id`                   | Bearer (isMainSystem) | `204`                       | `401`; `403`                                     |
| GET    | `/rest/v1/users?isSystem=eq.true`            | Bearer (isMainSystem) | `200` lista de funcionários | `401`; `403`                                     |
| POST   | `/rpc/create_attendant`                      | Bearer (isMainSystem) | `201` funcionário criado    | `401`; `403`; `409 email_taken`                  |
| DELETE | `/rest/v1/users?id=eq.:id&isSystem=eq.true`  | Bearer (isMainSystem) | `204`                       | `401`; `403`                                     |

> As políticas RLS do Supabase garantem que `isSystem` só acesse dados permitidos ao seu perfil; `isMainSystem` tem acesso irrestrito à área administrativa.

## 7. Modelo de dados

Tabela `users` (complemento — campos de controle de acesso)

| Campo                      | Tipo                     | Regra                                                                                                                     |
| -------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | uuid, chave primária     | —                                                                                                                         |
| `name`                     | texto                    | Nome de exibição                                                                                                          |
| `email`                    | texto, único, minúsculas | Obrigatório; usado para login                                                                                             |
| `password_hash`            | texto                    | Hash `argon2`; nunca texto puro                                                                                           |
| `phone`                    | texto, opcional          | Telefone de contato                                                                                                       |
| `isSystem`                 | booleano, padrão `false` | `true` para atendentes e proprietário                                                                                     |
| `isMainSystem`             | booleano, padrão `false` | `true` exclusivamente para o proprietário                                                                                 |
| `blocked`                  | booleano, padrão `false` | `true` bloqueia agendamentos do cliente                                                                                   |
| `active`                   | booleano, padrão `true`  | `false` impede login                                                                                                      |
| `photo_url`                | texto, opcional          | URL da foto de perfil no Supabase Storage; `null` por padrão; gerenciado pelo próprio usuário via tela de perfil (RF-005) |
| `created_at`, `updated_at` | data/hora UTC            | Preenchidos automaticamente                                                                                               |

Tabela `attendant_schedules`

| Campo                      | Tipo                     | Regra                                    |
| -------------------------- | ------------------------ | ---------------------------------------- |
| `id`                       | uuid, chave primária     | —                                        |
| `attendant_id`             | uuid, FK → `users.id`    | Atendente dono do expediente             |
| `day_of_week`              | inteiro (0=Dom … 6=Sáb)  | Dia da semana                            |
| `is_available`             | booleano, padrão `false` | Se o atendente está presente naquele dia |
| `start_time`               | hora, opcional           | Início do expediente                     |
| `end_time`                 | hora, opcional           | Fim do expediente                        |
| `break_start`              | hora, opcional           | Início da pausa/almoço                   |
| `break_end`                | hora, opcional           | Fim da pausa/almoço                      |
| `created_at`, `updated_at` | data/hora UTC            | Preenchidos automaticamente              |

> Constraint: `UNIQUE (attendant_id, day_of_week)` — um registro por atendente por dia da semana.

## 8. Telas e textos

Rotas React: `/gestao` (index com submódulos), `/gestao/servicos`, `/gestao/agendamentos`, `/gestao/expediente`, `/gestao/clientes` (isMainSystem), `/gestao/funcionarios` (isMainSystem).

**Menu interno da Gestão:**

- `Serviços` (todos os `isSystem`)
- `Agendamentos` (todos os `isSystem`)
- `Expediente` (todos os `isSystem`)
- `Clientes` (apenas `isMainSystem`)
- `Funcionários` (apenas `isMainSystem`)

**Submódulo Serviços:**

- `<h1>`: "Serviços". Listagem de cards com badge, preço, duração. Botão `Novo serviço`. Botão `Editar` por card.
- Formulário: campos Nome, Descrição, Valor (`R$`), Duração (`min`), Status (toggle `Disponível`/`Indisponível`), Atendentes habilitados (checkboxes), Fotos (upload, até 3, cada uma com botão `X`). Botões `Salvar` e `Cancelar`.

**Submódulo Agendamentos:**

- `<h1>`: "Agendamentos". Alternância lista/tabela. Filtros (atendente, data, status) para `isMainSystem`. Botão `Novo agendamento manual`. Ações por linha: `Aprovar`, `Recusar`, `Concluir`.

**Submódulo Expediente:**

- `<h1>`: "Meu Expediente". Para cada dia da semana: toggle de presença + campos de horário de início, fim, pausa início e pausa fim (habilitados quando presença = ativo). Botão `Salvar expediente`.

**Submódulo Clientes (`isMainSystem`):**

- `<h1>`: "Clientes". Tabela com nome, e-mail, telefone, status (ativo/bloqueado). Ações: `Editar`, `Bloquear`/`Desbloquear`, `Excluir`.
- Caixa de diálogo de exclusão: "Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita." — botões `Cancelar` e `Excluir`.

**Submódulo Funcionários (`isMainSystem`):**

- `<h1>`: "Funcionários". Listagem com nome, e-mail, telefone. Botão `Novo funcionário`. Ações: `Editar`, `Excluir`.
- Formulário: Nome, E-mail, Senha, Telefone, Cargo (`Atendente` — fixo).
- Caixa de diálogo de exclusão: "Tem certeza que deseja excluir este funcionário? Esta ação não pode ser desfeita." — botões `Cancelar` e `Excluir`.

Título do documento: `"Gestão — {Nome do Salão}"` (e sub-títulos por submódulo).

## 9. Acessibilidade

- Todos os formulários têm campos com `<label>` associado.
- O upload de fotos usa `<input type="file" accept="image/*">` com label descritivo.
- Badges de status usam texto, não apenas cor.
- Caixas de diálogo de confirmação são `role="dialog"` com `aria-modal="true"` e foco preso dentro.
- Tabelas de agendamentos e clientes usam `<table>` semântico com `<th scope="col">`.
- Botões de ação destrutiva (`Excluir`, `Bloquear`) têm `aria-label` descritivo identificando o item afetado (ex.: `"Excluir cliente Ana Silva"`).
- O menu interno da Gestão é navegável por teclado.

## 10. Critérios de aceite

| ID        | Dado / Quando / Então                                                                                                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-003-01 | **Dado** um cliente comum (`isSystem = false`), **quando** tenta acessar `/gestao`, **então** é redirecionado para `/` com mensagem de acesso negado.                                                           |
| CA-003-02 | **Dado** um atendente (`isSystem = true`), **quando** acessa `Gestão`, **então** vê os submódulos Serviços, Agendamentos e Expediente, mas não vê Clientes nem Funcionários.                                    |
| CA-003-03 | **Dado** o proprietário (`isMainSystem = true`), **quando** acessa `Gestão`, **então** vê todos os submódulos incluindo Clientes e Funcionários.                                                                |
| CA-003-04 | **Dado** um atendente na tela de Serviços, **quando** cria um novo serviço com 3 fotos e atendentes habilitados, **então** o serviço aparece no catálogo público e no formulário de agendamento.                |
| CA-003-05 | **Dado** um formulário de serviço com 3 fotos, **quando** o usuário tenta adicionar uma quarta, **então** o sistema bloqueia com mensagem informando o limite.                                                  |
| CA-003-06 | **Dado** uma solicitação `Pendente` para "Todos os atendentes", **quando** dois atendentes clicam em `Aprovar` ao mesmo tempo, **então** apenas o primeiro é vinculado; o segundo vê o agendamento já assumido. |
| CA-003-07 | **Dado** um agendamento marcado como `Concluído`, **quando** o cliente abre o site, **então** o popup de agradecimento e pedido de avaliação é exibido.                                                         |
| CA-003-08 | **Dado** um agendamento manual criado, **quando** um cliente tenta agendar o mesmo horário para o mesmo atendente, **então** o horário aparece como indisponível.                                               |
| CA-003-09 | **Dado** o proprietário na tela de Clientes, **quando** clica em `Excluir` um cliente, **então** uma caixa de diálogo de confirmação é exibida antes de excluir.                                                |
| CA-003-10 | **Dado** o proprietário clica em `Bloquear` em um cliente, **quando** esse cliente tenta agendar, **então** recebe a mensagem de bloqueio e o agendamento é impedido.                                           |
| CA-003-11 | **Dado** o proprietário cria um novo funcionário, **quando** o funcionário acessa o sistema com as credenciais criadas, **então** consegue fazer login e acessa a área de Gestão.                               |
| CA-003-12 | **Dado** o atendente configura o expediente, **quando** um cliente tenta agendar fora do horário configurado, **então** aquele slot não aparece como disponível.                                                |
| CA-003-13 | **Dado** um serviço com agendamento `Agendado`, **quando** o atendente clica em `Excluir`, **então** o sistema bloqueia com mensagem orientando a inativar o serviço primeiro.                                  |
| CA-003-14 | **Dado** um cliente com agendamento `Agendado`, **quando** o proprietário tenta excluí-lo, **então** o sistema bloqueia com mensagem de bloqueio.                                                               |
| CA-003-15 | **Dado** o proprietário na tela de Agendamentos, **quando** clica em `Cancelar` um agendamento `Pendente` ou `Agendado` de qualquer cliente, **então** o status muda para `Cancelado` e o horário é liberado.   |
| CA-003-16 | **Dado** o proprietário no Submódulo Expediente, **quando** edita o expediente de qualquer atendente, **então** as alterações são salvas e refletem nos slots disponíveis para aquele atendente.                |

## 11. Testes esperados (mínimo)

- **Frontend (Vitest + Testing Library):**
  - Guard de rota redireciona cliente comum de `/gestao`;
  - Atendente não vê submódulos Clientes/Funcionários;
  - Formulário de serviço valida limite de 3 fotos;
  - Formulário de serviço tem todos os campos com label;
  - Tabela de agendamentos renderiza colunas corretas;
  - Caixa de diálogo de exclusão exibida ao clicar em `Excluir` (cliente e funcionário);
  - Toggle de bloqueio de cliente altera estado corretamente na interface.
- **Backend / RPC (Supabase):** RLS impede atendente de acessar dados de outros atendentes; `isMainSystem` acessa tudo; agendamento fantasma bloqueia slot corretamente.
- **Execução real:** roteiro manual de criação de serviço → agendamento pelo cliente → aprovação pelo atendente → conclusão → popup para o cliente, registrado em `docs/`.

## 12. Notas de implementação (armadilhas conhecidas)

- As políticas RLS do Supabase precisam ser escritas cuidadosamente: `isSystem` lê apenas seus próprios agendamentos; `isMainSystem` lê todos. Testar cada política isoladamente antes de integrar.
- O upload de fotos para o Supabase Storage deve retornar uma URL pública assinada; armazenar apenas a URL no array `services.photos`, não o arquivo em base64.
- A remoção de uma foto (botão `X`) deve remover o arquivo do Storage imediatamente para evitar acúmulo de arquivos órfãos. Se isso não for viável em edição, implementar uma etapa de reconciliação ao salvar.
- O formulário de serviço deve diferenciar criação de edição (método POST vs PATCH) usando o mesmo componente com modo controlado por prop.
- A alternância lista/tabela na visualização de agendamentos deve preservar os filtros aplicados ao trocar o formato.
- Os submódulos Clientes e Funcionários devem ser lazy-loaded e não renderizados (nem no DOM) para usuários sem `isMainSystem = true`.

## 13. Fora de escopo

Edição dos dados do estabelecimento pela interface (previsto como evolução futura via `Gestão`), relatórios e dashboards, notificações push/SMS para atendentes, histórico de alterações de status de agendamentos, gestão de múltiplas unidades do salão, controle de estoque de produtos, internacionalização.

## 14. Definition of Done

- [ ] Rota `/gestao` protegida: cliente comum redirecionado, atendente e proprietário com acesso correto.
- [ ] Submódulos Serviços, Agendamentos e Expediente funcionais para atendentes.
- [ ] Submódulos Clientes e Funcionários visíveis e funcionais exclusivamente para o proprietário.
- [ ] Criação e edição de serviços com upload de fotos (máx. 3) e seleção de atendentes habilitados.
- [ ] Aceitação, recusa e conclusão de agendamentos funcionando e refletindo no status do cliente.
- [ ] Agendamento manual ("fantasma") bloqueando o horário na agenda sem criar usuário.
- [ ] Expediente configurável por dia com impacto direto nos slots disponíveis no agendamento.
- [ ] Bloqueio de cliente funcional e impedindo novos agendamentos.
- [ ] Criação de funcionário com acesso imediato ao sistema.
- [ ] Exclusão de serviço com verificação de agendamentos `Agendado`; mensagem de bloqueio se necessário.
- [ ] Exclusão de cliente com verificação de agendamentos `Agendado`; mensagem de bloqueio se necessário.
- [ ] Proprietário pode cancelar agendamentos via Gestão > Agendamentos.
- [ ] Proprietário pode editar expediente de qualquer atendente.
- [ ] Upload de foto de serviço com validação de 5 MB por arquivo.
- [ ] Caixas de diálogo de confirmação antes de todas as exclusões.
- [ ] Testes mínimos de frontend e RLS passando.
- [ ] Nenhum erro no console do navegador no fluxo principal.
