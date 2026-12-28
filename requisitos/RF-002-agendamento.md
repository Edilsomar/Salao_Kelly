# RF-002 — Agendamento e Meus Agendamentos

| Campo        | Valor                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID           | RF-002                                                                                                                                                                          |
| Tipo         | Funcional                                                                                                                                                                       |
| Quem executa | Equipe de desenvolvimento                                                                                                                                                       |
| Depende de   | RF-001 (catálogo de serviços e header), RF-003 (expediente dos atendentes), RF-004 (autenticação e controle de sessão)                                                          |
| Produto      | Sistema de Agendamento — Salão                                                                                                                                                  |
| Entregável   | Tela de agendamento filter-first com containers de slots por atendente, proteção de agendamento para usuários autenticados, tela "Meus Agendamentos" com histórico e avaliações |

## 1. Objetivo

Permitir que clientes autenticados solicitem agendamentos escolhendo serviço, atendente, data e horário disponível. A tela de agendamento só é acessada a partir do botão `Agendar` em um card de serviço ou na tela de detalhes do serviço — nunca por navegação direta sem contexto de serviço. Os slots são calculados dinamicamente pelo servidor com base na duração do serviço e na agenda de cada atendente: não há intervalo fixo pré-definido. A reserva de horário é atômica (sem conflito de concorrência), clientes bloqueados não conseguem agendar, dados preenchidos são preservados durante o fluxo de login e o cliente tem visibilidade completa do histórico — com opção de cancelar (dentro do prazo) e avaliar serviços concluídos.

## 2. História de usuário

Como cliente do salão, quero clicar em `Agendar` em um serviço específico, filtrar por atendente e data, ver os horários disponíveis calculados automaticamente para a duração daquele serviço e confirmar meu agendamento, para garantir minha vaga sem precisar ligar ou enviar mensagem. Como cliente autenticado, quero ver todos os meus agendamentos em um único lugar, cancelar quando necessário e avaliar os serviços que já realizei.

## 3. Requisitos funcionais

Cada linha abaixo é uma entrega independente, revisável e testável, na ordem em que deve ser construída.

RF-002.1: **Rota e ponto de entrada da tela de Agendamento** — a rota `/agendamento` é pública mas **exige `service_id` como query param** (`/agendamento?service_id=:id`). Se o usuário navegar diretamente para `/agendamento` sem `service_id`, o sistema redireciona imediatamente para `/` (catálogo de serviços). O `service_id` é passado automaticamente pelo botão `Agendar` presente nos cards da tela Hero (RF-001.4) e na tela de detalhes do serviço (RF-001.5). Layout da tela: `<h1>` "Agendar serviço", seguido da seção de filtros e, após a busca, dos containers de horários disponíveis.

RF-002.2: **Formulário de filtro — campo Serviço** — criar `<select>` "Serviço" pré-selecionado com o serviço referente ao `service_id` recebido na URL. O select lista apenas os serviços com status `disponível`. O usuário pode alterar o serviço selecionado; ao alterar, o campo Atendente é atualizado dinamicamente para listar apenas os atendentes habilitados para o novo serviço e os containers de horários (se já exibidos) são ocultados até nova busca.

RF-002.3: **Formulário de filtro — campo Atendente** — criar `<select>` "Atendente" com opção padrão **"Todos os atendentes"**. Listar apenas os atendentes habilitados para o serviço selecionado (`service_attendants`). Ao alterar o atendente, os containers de horários (se já exibidos) são ocultados até nova busca.

RF-002.4: **Formulário de filtro — campo Data** — criar seletor de data com proteção que impede a seleção de qualquer data anterior à data atual. Ao alterar a data, os containers de horários (se já exibidos) são ocultados até nova busca.

RF-002.5: **Botão "Buscar horários" e exibição de containers** — ao clicar em "Buscar horários" com Serviço, Atendente e Data preenchidos, o sistema consulta o servidor (RPC Supabase) e exibe os resultados:

- **Se "Todos os atendentes":** exibe um container para cada atendente habilitado para aquele serviço e disponível naquele dia. Cada container mostra o nome e foto do atendente e sua grade de slots disponíveis.
- **Se atendente específico:** exibe apenas o container daquele atendente.
- Se nenhum atendente tiver horário disponível, exibir mensagem: `"Não há horários disponíveis para esta data. Tente outra data ou atendente."`.

RF-002.6: **Cálculo e exibição de slots** — cada slot exibe o intervalo completo de tempo: `"HH:MM – HH:MM"` (início e término calculados com base na duração do serviço selecionado). Um slot só é **disponível** (clicável) se a duração inteira do serviço couber no tempo livre do atendente sem sobreposição com qualquer agendamento existente nos status `Pendente`, `Agendado` ou agendamentos manuais (`is_ghost = true`). Slots que não atendem essa condição são exibidos visualmente inativos/desabilitados (não podem ser clicados). Se o usuário tentar forçar um slot indisponível (via teclado ou race condition), exibir: `"Esse horário não está disponível, agende outro horário por favor!"`.

> **Regra de cálculo:** o intervalo base entre candidatos de início = duração do serviço selecionado. Se o expediente começa às 08:00 e o serviço tem 1h20, os candidatos são: 08:00, 09:20, 10:40, 12:00… Para cada candidato, o servidor verifica se a janela `[início, início + duração)` se sobrepõe a algum agendamento existente (`pending`, `scheduled`, `is_ghost = true`). Se sobrepõe → slot `available: false` (exibido desabilitado); se não sobrepõe → slot `available: true` (clicável). Exemplo: serviço de 1h20, agendamento existente das 08:00–09:00 e outro das 09:30–10:30 — o candidato 09:20 (terminaria 10:40) sobrepõe o de 09:30 → `available: false`. O candidato 10:40 (terminaria 12:00) não sobrepõe nada → `available: true`.

RF-002.7: **Seleção de slot e card de resumo "Sua visita"** — ao clicar em um slot disponível, ele fica marcado como selecionado (apenas um slot por vez em toda a página) e um card de resumo "Sua visita" é exibido (ou atualizado) com os dados: `Serviço:` nome, `Atendente:` nome (ou "A definir" quando "Todos os atendentes"), `Data:` data selecionada, `Horário:` intervalo do slot selecionado, `Valor:` preço do serviço. O card contém o botão `Agendar`. Os dados do card são atualizados em tempo real conforme o usuário altera o filtro ou seleciona outro slot.

RF-002.8: **Fluxo de autenticação com preservação de estado** — ao clicar em `Agendar` sem estar autenticado, exibir um popup informando que é necessário estar logado para agendar, com botão que direciona para a tela de Login (RF-004). Os dados já preenchidos (serviço, atendente, data, horário selecionado) devem ser persistidos em `sessionStorage` (chave `booking_draft`) e restaurados automaticamente após o login ou cadastro, redirecionando o usuário de volta para `/agendamento?service_id=:id` com o filtro já preenchido e a busca re-executada.

RF-002.9: **Envio do agendamento e bloqueio atômico** — ao clicar em `Agendar` estando autenticado, o back-end (Supabase RPC com lock) verifica atomicamente se o horário ainda está disponível antes de gravar. Se disponível, gravar com status inicial `Pendente` e exibir mensagem de sucesso: `"Sua solicitação de agendamento foi enviada! Aguarde a confirmação."`. Se o horário foi ocupado por outro cliente milissegundos antes, exibir: `"Ops, esse horário já foi preenchido. Escolha outro horário, por favor!"`.

RF-002.10: **Verificação de bloqueio do cliente** — antes de processar o envio do agendamento, verificar se o cliente autenticado está bloqueado. Se bloqueado, impedir o agendamento e exibir a mensagem: `"Você não pode agendar um horário pois está bloqueado por não comparecer a um agendamento anterior, para ser desbloqueado entrar em contato com o proprietário."`.

RF-002.11: **Atribuição quando "Todos os atendentes"** — quando o cliente não especifica atendente, a solicitação `Pendente` fica visível para todos os atendentes aptos a realizar o serviço e que estejam livres naquele horário, ordenada da mais antiga para a mais recente na visão dos atendentes. O primeiro atendente a aceitar a solicitação assume o atendimento (status muda para `Agendado`, vinculado ao atendente que aceitou). Quando um atendente recusa, a solicitação some **apenas para ele** e continua visível para os demais. Se a data e horário da solicitação forem ultrapassados sem nenhum aceite, o sistema automaticamente muda o status para `Não agendado (horário indisponível)` e o cliente recebe notificação in-app com a mensagem: `"Nenhum atendente confirmou sua solicitação para [serviço] em [data] às [horário]. Por favor, tente novamente ou entre em contato conosco."`. O card "Sua visita" exibe "A definir" no campo Atendente até a confirmação.

RF-002.12: **Rota "Meus Agendamentos"** — criar a rota `/meus-agendamentos` acessível apenas para usuários autenticados (guard de rota). Exibir o histórico de agendamentos do cliente autenticado em formato de tabela, ordenada da data mais recente para a mais antiga.

RF-002.13: **Tabela "Meus Agendamentos"** — a tabela deve exibir as colunas: Serviço, Atendente, Data, Horário, Valor, Situação e Ações. Os status possíveis são: `Pendente`, `Agendado`, `Concluído`, `Cancelado`, `Não agendado (horário indisponível)`. Na coluna Ações, exibir o botão `Cancelar` para agendamentos elegíveis e o botão `Avaliar` para agendamentos com status `Concluído` não avaliados.

RF-002.14: **Cancelamento de agendamento** — permitir cancelamento para agendamentos com status `Pendente` ou `Agendado` até **1 hora antes** do horário marcado. Ao cancelar dentro do prazo: status muda para `Cancelado` e o horário fica disponível imediatamente na agenda do atendente. Se faltar menos de 1 hora, bloquear o cancelamento e exibir mensagem informando que não é possível cancelar e o motivo (prazo mínimo de 1 hora de antecedência).

RF-002.15: **Avaliação a partir de "Meus Agendamentos"** — para agendamentos com status `Concluído`, exibir o botão `Avaliar` que abre formulário para atribuir nota de 1 a 5 estrelas e escrever comentário. Após envio, a avaliação fica vinculada ao agendamento (`appointment_id` único em `reviews`). Esta é a **única** forma de criar uma nova avaliação no sistema.

## 4. Regras de negócio

RN-002.1: A tela `/agendamento` **não exibe nenhum conteúdo de agendamento** sem `service_id` na query string. O redirecionamento para `/` ocorre imediatamente no carregamento, antes de qualquer renderização de formulário.

RN-002.2: Os containers de slots só são exibidos **após** o usuário clicar em "Buscar horários" com todos os campos de filtro preenchidos. Alterar qualquer campo de filtro após a busca oculta os containers até nova busca.

RN-002.3: O horário de um agendamento é bloqueado a partir do status `Pendente`, não apenas após aprovação (`Agendado`). Isso garante que dois clientes não consigam reservar o mesmo slot simultaneamente.

RN-002.4: O bloqueio do horário é feito de forma atômica no banco de dados (Supabase RPC com `SELECT FOR UPDATE` ou equivalente), evitando race conditions.

RN-002.5: Clientes com `blocked = true` não podem enviar agendamentos. A verificação é feita no servidor antes de qualquer escrita.

RN-002.6: Um slot é calculado como **disponível** somente se a janela `[início, início + duração_do_serviço)` não se sobreponha a nenhum agendamento existente com status `Pendente`, `Agendado` ou `is_ghost = true` para aquele atendente naquela data. A lógica de cálculo reside exclusivamente no servidor (RPC/view Supabase); o frontend apenas renderiza o resultado.

RN-002.7: Quando o cliente seleciona "Todos os atendentes", a solicitação é enviada para todos os atendentes livres; quem aceitar primeiro assume. O card "Sua visita" exibe "A definir" no campo Atendente até a confirmação.

RN-002.8: Os dados do formulário de agendamento devem ser preservados durante o fluxo de login/cadastro, utilizando `sessionStorage` (chave `booking_draft`), e restaurados automaticamente após a autenticação. `booking_draft` é limpo após agendamento bem-sucedido e nunca contém dados sensíveis.

RN-002.9: Cancelamentos só são permitidos até 1 hora antes do horário agendado. Após esse prazo, o cancelamento é bloqueado pelo sistema. Ao cancelar dentro do prazo, o horário retorna imediatamente à disponibilidade do atendente.

RN-002.10: Um agendamento `Concluído` pode gerar no máximo uma avaliação (constraint `UNIQUE` em `reviews.appointment_id`). Se o cliente tentar avaliar novamente, o sistema exibe mensagem adequada.

RN-002.11: Agendamentos com status `Cancelado` ou `Não agendado (horário indisponível)` não exibem o botão `Avaliar`.

RN-002.12: A tela `/meus-agendamentos` é exclusiva para usuários autenticados com `isSystem = false` e `isMainSystem = false` (clientes). Atendentes e proprietários gerenciam agendamentos via `Gestão` (RF-003).

## 5. Fluxo de referência

**Fluxo de agendamento (via card/detalhe → filter-first → confirmar):**

1. Cliente clica em `Agendar` em um card de serviço ou na tela de detalhes → vai para `/agendamento?service_id=:id`.
2. A tela carrega com o serviço pré-selecionado. Campo Atendente em "Todos os atendentes". Campo Data em branco.
3. Cliente ajusta atendente (opcional) e seleciona uma data.
4. Clica em "Buscar horários".
5. O sistema exibe um container por atendente (ou só o atendente selecionado), cada um com sua grade de slots no formato `"HH:MM – HH:MM"`.
6. Cliente clica em um slot disponível → card "Sua visita" aparece/atualiza com os dados.
7. Cliente clica em `Agendar`:
   - Sem login → popup de login → dados preservados em `sessionStorage` → faz login → retorna para `/agendamento?service_id=:id` com filtro restaurado e busca re-executada.
   - Com login → sistema verifica bloqueio do cliente → sistema verifica disponibilidade atômica → grava `Pendente` → exibe mensagem de sucesso.

**Fluxo de cancelamento:**

1. Cliente acessa `Meus Agendamentos`.
2. Clica em `Cancelar` em um agendamento `Pendente` ou `Agendado`.
3. Sistema verifica se falta mais de 1 hora → se sim, confirma e muda para `Cancelado`, libera o horário; se não, exibe mensagem de bloqueio.

**Fluxo de avaliação:**

1. Cliente acessa `Meus Agendamentos`.
2. Clica em `Avaliar` em um agendamento `Concluído`.
3. Preenche nota (1–5 estrelas) e comentário opcional.
4. Envia → avaliação gravada em `reviews` vinculada ao agendamento.

## 6. Contrato da API (Supabase)

| Método | Rota / RPC                              | Autenticação | Sucesso                       | Erros                                                   |
| ------ | --------------------------------------- | ------------ | ----------------------------- | ------------------------------------------------------- |
| GET    | `/rest/v1/services?status=eq.available` | Não          | `200` serviços disponíveis    | —                                                       |
| GET    | `/rest/v1/service_attendants`           | Não          | `200` relações serviço↔atend. | —                                                       |
| GET    | `/rpc/get_available_slots`              | Não          | `200` slots disponíveis       | `404 service_not_found`; `422 no_schedule_configured`   |
| POST   | `/rpc/create_appointment`               | Bearer       | `200` agendamento criado      | `409 slot_unavailable`; `403 client_blocked`            |
| GET    | `/rest/v1/appointments?user_id=eq.:id`  | Bearer       | `200` meus agendamentos       | `401 unauthorized`                                      |
| PATCH  | `/rpc/cancel_appointment`               | Bearer       | `200` cancelado               | `422 cancellation_deadline_passed`; `401 unauthorized`  |
| POST   | `/rest/v1/reviews`                      | Bearer       | `201` avaliação criada        | `409 already_reviewed`; `422 appointment_not_concluded` |

> `create_appointment` deve ser uma Edge Function ou RPC com lock para garantir atomicidade.
> `get_available_slots` recebe `service_id`, `attendant_id` (opcional), `date` e retorna os slots calculados por atendente.

```json
// GET /rpc/get_available_slots — parâmetros
{
  "service_id": "uuid",
  "attendant_id": "uuid | null",
  "date": "2026-12-20"
}

// Resposta 200 — "Todos os atendentes"
[
  {
    "attendant_id": "uuid",
    "attendant_name": "Maria",
    "attendant_photo": "url",
    "slots": [
      { "start": "08:00", "end": "09:20", "available": true },
      { "start": "09:00", "end": "10:20", "available": false },
      { "start": "10:30", "end": "11:50", "available": true }
    ]
  },
  {
    "attendant_id": "uuid",
    "attendant_name": "Ana",
    "attendant_photo": "url",
    "slots": [
      { "start": "08:00", "end": "09:20", "available": true }
    ]
  }
]

// POST /rpc/create_appointment — requisição
{
  "service_id": "uuid",
  "attendant_id": "uuid | null",
  "date": "2026-12-20",
  "time": "10:30",
  "user_id": "uuid"
}

// Resposta 200
{
  "id": "uuid",
  "status": "pending",
  "service": { "id": "uuid", "name": "Corte de Cabelo" },
  "attendant": { "id": "uuid", "name": "Maria" },
  "date": "2026-12-20",
  "time": "10:30"
}

// Resposta 409 — slot ocupado
{ "error": { "code": "slot_unavailable", "message": "Ops, esse horário já foi preenchido. Escolha outro horário, por favor!" } }

// Resposta 403 — cliente bloqueado
{ "error": { "code": "client_blocked", "message": "Você não pode agendar um horário pois está bloqueado por não comparecer a um agendamento anterior, para ser desbloqueado entrar em contato com o proprietário." } }
```

## 7. Modelo de dados

Tabela `appointments`

| Campo                      | Tipo                                                                       | Regra                                           |
| -------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------- |
| `id`                       | uuid, chave primária                                                       | —                                               |
| `user_id`                  | uuid, FK → `users.id`, opcional                                            | Nulo para agendamentos manuais ("fantasma")     |
| `service_id`               | uuid, FK → `services.id`                                                   | Serviço agendado                                |
| `attendant_id`             | uuid, FK → `users.id`, opcional                                            | Nulo enquanto "Todos os atendentes" / A definir |
| `date`                     | data                                                                       | Data do atendimento                             |
| `time`                     | hora                                                                       | Horário de início do atendimento                |
| `status`                   | enum: `pending`, `scheduled`, `concluded`, `cancelled`, `slot_unavailable` | Padrão `pending`                                |
| `is_ghost`                 | booleano, padrão `false`                                                   | `true` para agendamentos manuais ("fantasma")   |
| `ghost_client_name`        | texto, opcional                                                            | Nome do cliente para agendamento fantasma       |
| `price_at_booking`         | decimal                                                                    | Valor do serviço no momento do agendamento      |
| `cancelled_at`             | data/hora UTC, opcional                                                    | Preenchido ao cancelar                          |
| `created_at`, `updated_at` | data/hora UTC                                                              | Preenchidos automaticamente                     |

> O `price_at_booking` é copiado de `services.price` no momento do agendamento para preservar o histórico caso o preço do serviço seja alterado posteriormente.

## 8. Telas e textos

Rotas React: `/agendamento?service_id=:id` (pública, requer `service_id`), `/meus-agendamentos` (privada — clientes).

**Tela de Agendamento (`/agendamento?service_id=:id`):**

- `<h1>`: "Agendar serviço".
- Seção de filtros:
  - `Serviço` (select pré-selecionado com o serviço do `service_id`; lista apenas serviços disponíveis).
  - `Atendente` (select, padrão "Todos os atendentes"; lista atendentes do serviço).
  - `Data` (date picker; não permite datas passadas).
  - Botão `Buscar horários`.
- Seção de resultados (exibida apenas após busca):
  - Um container por atendente (ou somente o atendente selecionado).
  - Cada container: nome do atendente, foto (se disponível), grade de slots `"HH:MM – HH:MM"`.
  - Slots disponíveis: clicáveis. Slots indisponíveis: exibidos desabilitados com indicação visual e textual.
  - Mensagem quando sem resultados: `"Não há horários disponíveis para esta data. Tente outra data ou atendente."`.
- Card "Sua visita" (exibido após seleção de slot):
  - `Serviço:`, `Atendente:` (ou "A definir"), `Data:`, `Horário:` (intervalo completo), `Valor:`.
  - Botão `Agendar`.

**Popup de login obrigatório:** "Para confirmar seu agendamento, você precisa estar logado." — botão `Entrar` e botão `Cancelar`.

**Mensagem de sucesso:** "Sua solicitação de agendamento foi enviada! Aguarde a confirmação."

**Mensagens de erro:**

- `"Esse horário não está disponível, agende outro horário por favor!"`
- `"Ops, esse horário já foi preenchido. Escolha outro horário, por favor!"`
- `"Você não pode agendar um horário pois está bloqueado por não comparecer a um agendamento anterior, para ser desbloqueado entrar em contato com o proprietário."`
- `"Não há horários disponíveis para esta data. Tente outra data ou atendente."`

**Tela "Meus Agendamentos" (`/meus-agendamentos`):**

- `<h1>`: "Meus Agendamentos".
- Tabela com colunas: Serviço, Atendente, Data, Horário, Valor, Situação, Ações.
- Coluna Ações: botão `Cancelar` (agendamentos `Pendente`/`Agendado` com > 1h de antecedência), botão `Avaliar` (agendamentos `Concluído` não avaliados).
- Formulário de avaliação (inline ou modal): seletor de estrelas 1–5 + campo de comentário + botão `Enviar avaliação`.

**Mensagem de bloqueio de cancelamento:** "Não é possível cancelar este agendamento. O prazo mínimo de 1 hora de antecedência já passou."

Título do documento: `"Agendar serviço — {Nome do Salão}"`, `"Meus Agendamentos — {Nome do Salão}"`.

## 9. Acessibilidade

- O formulário de filtro é navegável e operável apenas por teclado.
- Cada campo `<select>` e o date picker têm `<label>` associado.
- Os botões de slot comunicam estado com `aria-pressed` e `aria-disabled`; slots indisponíveis têm `aria-label` descritivo (ex.: `"08:00 – 09:20 — indisponível"`).
- O card "Sua visita" usa `aria-live="polite"` para anunciar atualizações em tempo real sem interromper o usuário.
- O popup de login é uma `role="dialog"` com `aria-modal="true"` e foco preso dentro enquanto aberto.
- O formulário de avaliação com estrelas usa grupo de `radio` com `fieldset`/`legend`.
- Nenhum estado é indicado apenas por cor.
- Containers de atendentes usam `<section>` com `aria-label` identificando o nome do atendente.

## 10. Critérios de aceite

| ID        | Dado / Quando / Então                                                                                                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-002-01 | **Dado** acesso direto a `/agendamento` sem `service_id`, **quando** a página carrega, **então** o usuário é redirecionado para `/` antes de qualquer renderização de formulário.                                                   |
| CA-002-02 | **Dado** acesso via botão `Agendar` de um card, **quando** a página `/agendamento?service_id=:id` carrega, **então** o campo Serviço está pré-selecionado com o serviço do card.                                                    |
| CA-002-03 | **Dado** o formulário de filtro, **quando** o usuário ainda não clicou em "Buscar horários", **então** nenhum container de slots é exibido.                                                                                         |
| CA-002-04 | **Dado** filtro com "Todos os atendentes", **quando** o usuário clica em "Buscar horários", **então** um container por atendente disponível é exibido, cada um com sua grade de slots.                                              |
| CA-002-05 | **Dado** filtro com atendente específico, **quando** o usuário clica em "Buscar horários", **então** apenas o container daquele atendente é exibido.                                                                                |
| CA-002-06 | **Dado** um serviço de 1h20 e agendamento existente das 09:30, **quando** o usuário busca horários, **então** o slot iniciando às 09:00 (terminaria 10:20) aparece desabilitado (conflito detectado pelo servidor).                 |
| CA-002-07 | **Dado** um slot selecionado, **quando** o usuário altera qualquer campo de filtro, **então** os containers são ocultados e o card "Sua visita" é limpo/ocultado até nova busca.                                                    |
| CA-002-08 | **Dado** um visitante sem login que selecionou slot e clicou em `Agendar`, **quando** o popup aparece e o usuário conclui o login, **então** retorna para `/agendamento?service_id=:id` com filtro restaurado e busca re-executada. |
| CA-002-09 | **Dado** um cliente bloqueado, **quando** tenta agendar, **então** recebe a mensagem de bloqueio e o agendamento não é criado.                                                                                                      |
| CA-002-10 | **Dado** dois clientes tentando o mesmo slot simultaneamente, **quando** ambos clicam em `Agendar`, **então** apenas o primeiro obtém sucesso; o segundo recebe mensagem de slot indisponível.                                      |
| CA-002-11 | **Dado** um agendamento `Pendente` com mais de 1 hora de antecedência, **quando** o cliente clica em `Cancelar`, **então** o status muda para `Cancelado` e o horário fica disponível.                                              |
| CA-002-12 | **Dado** um agendamento `Agendado` com menos de 1 hora de antecedência, **quando** o cliente tenta cancelar, **então** o sistema exibe mensagem de bloqueio e o agendamento não é alterado.                                         |
| CA-002-13 | **Dado** um agendamento `Concluído`, **quando** o cliente clica em `Avaliar`, **então** pode atribuir nota de 1 a 5 estrelas e comentário; após envio, a avaliação aparece na tela de detalhes do serviço.                          |
| CA-002-14 | **Dado** um agendamento já avaliado, **quando** o cliente tenta avaliar novamente, **então** o sistema bloqueia com mensagem adequada.                                                                                              |
| CA-002-15 | **Dado** a tela "Meus Agendamentos", **quando** exibida, **então** os agendamentos estão ordenados da data mais recente para a mais antiga.                                                                                         |

## 11. Testes esperados (mínimo)

- **Frontend (Vitest + Testing Library):**
  - Acesso sem `service_id` redireciona para `/`;
  - Serviço pré-selecionado ao carregar com `service_id` válido;
  - Containers não renderizados antes de clicar em "Buscar horários";
  - Containers aparecem após busca (mock RPC);
  - Alterar filtro após busca oculta containers;
  - Slot desabilitado não pode ser clicado;
  - Card "Sua visita" atualiza ao selecionar slot;
  - Popup de login exibido ao clicar `Agendar` sem autenticação;
  - Dados preservados no `sessionStorage` e restaurados após login;
  - Mensagem de sucesso exibida após agendamento;
  - Mensagem de bloqueio para cliente bloqueado;
  - Mensagem de sem horários quando servidor retorna lista vazia;
  - Tabela "Meus Agendamentos" renderiza colunas corretas;
  - Botão `Cancelar` visível para `Pendente`/`Agendado` e oculto para outros status;
  - Botão `Avaliar` visível apenas para `Concluído` não avaliado;
  - Cancelamento bloqueado com menos de 1 hora de antecedência.
- **Backend / RPC (Supabase):** atomicidade do `create_appointment` com lock; verificação de bloqueio do cliente antes de gravar; `get_available_slots` retorna slots corretos considerando duração do serviço e agendamentos existentes.
- **Execução real:** roteiro manual do fluxo completo — clicar em `Agendar` no card → buscar horários → selecionar slot → login → confirmar → ver em "Meus Agendamentos" → cancelar — registrado em `docs/`.

## 12. Notas de implementação (armadilhas conhecidas)

- O RPC `get_available_slots` precisa receber `service_id` (para obter a duração), `attendant_id` (opcional) e `date`. Para cada atendente, gera candidatos de início com o intervalo base definido (ver P-01a no discovery), descarta os que colidem com agendamentos existentes (`pending`, `scheduled`, `is_ghost = true`) e retorna os válidos com `available: true/false`. Retornar slots `available: false` permite ao frontend exibi-los como desabilitados visualmente.
- A busca re-executada após restauração do `booking_draft` deve incluir o estado completo do filtro (serviço, atendente, data) para que o cliente veja o contexto anterior sem precisar refazer tudo manualmente.
- O redirect após login para `/agendamento?service_id=:id` deve preservar **todos** os query params relevantes do `booking_draft`, não apenas o `service_id`.
- O RPC `create_appointment` **precisa de lock** antes de inserir; sem isso, dois clientes simultâneos podem passar pela verificação e ambos gravar.
- A preservação de dados no `sessionStorage` deve usar a chave `booking_draft` exclusivamente, ser limpa após o agendamento bem-sucedido e nunca armazenar dados sensíveis.
- Os status em inglês no banco (`pending`, `scheduled`, `concluded`, `cancelled`, `slot_unavailable`) devem ser mapeados para português apenas na camada de apresentação.
- Ao alterar o campo Serviço, o campo Atendente deve ser resetado para "Todos os atendentes" e recarregado com os atendentes do novo serviço.

## 13. Fora de escopo

Taxa de agendamento/sinal antecipado, intervalo automático fixo entre atendimentos, refresh token (RF-004), gestão de agendamentos pelo atendente/proprietário (RF-003), cadastro de serviços (RF-003), notificações push/SMS, integração com calendário externo, histórico de alterações de status, acesso direto a `/agendamento` sem contexto de serviço.

## 14. Definition of Done

- [ ] Acesso sem `service_id` redireciona para `/`; acesso com `service_id` carrega serviço pré-selecionado.
- [ ] Formulário de filtro (Serviço, Atendente, Data + botão "Buscar horários") funcional.
- [ ] Containers de slots exibidos apenas após busca, um por atendente quando "Todos".
- [ ] Slots mostram intervalo completo `"HH:MM – HH:MM"` com cálculo correto baseado na duração do serviço.
- [ ] Slots indisponíveis exibidos como desabilitados; conflitos calculados pelo servidor.
- [ ] Card "Sua visita" exibido/atualizado ao selecionar slot; botão `Agendar` presente.
- [ ] Botão `Agendar` exige autenticação; dados preservados e restaurados após login.
- [ ] Envio atômico sem race condition; mensagem de erro clara quando slot é preenchido por outro cliente.
- [ ] Clientes bloqueados recebem mensagem e não conseguem agendar.
- [ ] Tela `/meus-agendamentos` privada com tabela ordenada e ações corretas por status.
- [ ] Cancelamento funcionando com verificação de prazo de 1 hora.
- [ ] Avaliação a partir de agendamento `Concluído` gravada e visível na tela de detalhes do serviço.
- [ ] Testes mínimos de frontend e RPC passando.
- [ ] Nenhum erro no console do navegador no fluxo principal.
