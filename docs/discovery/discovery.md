# Discovery — Sistema de Agendamento Kelly-Care

| Campo         | Valor                          |
| ------------- | ------------------------------ |
| Versão        | 1.0                            |
| Data          | 2026-12-21                     |
| Baseado em    | RF-001, RF-002, RF-003, RF-004 |
| Próximo passo | Software Design Document (SDD) |

---

## 1. Contexto

### 1.1 Qual necessidade existe?

A proprietária do salão **Kelly-Care** precisa substituir o agendamento manual (telefone/mensagem) por um **sistema web centralizado** que:

- Funcione como vitrine digital do salão — apresentando o espaço, os serviços, preços e horários de atendimento para qualquer visitante, sem necessidade de cadastro.
- Permita que clientes **agendem online** escolhendo serviço, atendente, data e horário disponível, com reserva atômica (sem conflito de concorrência).
- Dê aos clientes visibilidade total do próprio histórico de agendamentos, com opção de cancelar (dentro do prazo) e avaliar serviços concluídos.
- Ofereça aos atendentes uma área administrativa para gerenciar sua própria agenda, serviços e disponibilidade.
- Dê à proprietária controle total sobre todos os agendamentos, clientes e funcionários.

### 1.2 Quem solicita?

| Papel            | Identificação no sistema                 | Descrição                                                               |
| ---------------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| **Proprietária** | `isMainSystem = true`                    | Kelly — acesso irrestrito a tudo, incluindo clientes e funcionários     |
| **Atendente**    | `isSystem = true, isMainSystem = false`  | Funcionários do salão — gerenciam própria agenda, serviços e expediente |
| **Cliente**      | `isSystem = false, isMainSystem = false` | Clientes cadastrados — agendam, cancelam e avaliam                      |
| **Visitante**    | Não autenticado                          | Qualquer pessoa — visualiza vitrine e catálogo sem login                |

### 1.3 Qual o resultado esperado?

Um sistema web responsivo com quatro módulos integrados:

| Módulo           | RF     | Entregável principal                                                                    |
| ---------------- | ------ | --------------------------------------------------------------------------------------- |
| **Vitrine/Hero** | RF-001 | Tela pública com foto comercial, endereço, horários, catálogo de serviços e avaliações  |
| **Agendamento**  | RF-002 | Formulário de agendamento + "Meus Agendamentos" com histórico, cancelamento e avaliação |
| **Gestão**       | RF-003 | Área administrativa com serviços, agendamentos, expediente, clientes e funcionários     |
| **Autenticação** | RF-004 | Cadastro, login JWT, sessão persistida, guards de rota, logout e recuperação de senha   |

**Stack definida:** React (frontend), Supabase (Auth + PostgreSQL + Storage + Edge Functions/RPC), TypeScript implícito pelo contexto.

---

## 2. Regras

### 2.1 Atores e perfis de acesso

```
Visitante  ──→ Tela Hero, Catálogo, Detalhes de Serviço       (público, sem login)
Cliente    ──→ + Agendamento, Meus Agendamentos, Avaliações   (login obrigatório)
Atendente  ──→ + Gestão: Serviços, Agendamentos, Expediente   (isSystem = true)
Proprietária──→ + Gestão: Clientes, Funcionários              (isMainSystem = true)
```

Flags de perfil (`isSystem`, `isMainSystem`) são definidas no banco e **nunca** podem ser alteradas pelo próprio usuário no cadastro. Clientes auto-cadastrados recebem `false` em ambas automaticamente.

### 2.2 Entradas por módulo

**RF-001 — Vitrine:**

- `salon_info`: nome, foto comercial (`photo_url`), endereço, `business_hours` (JSONB com `{ day, open, close, active }`).
- `services`: nome, descrição, preço, duração, status, até 3 fotos.
- `reviews`: nota 1–5, comentário, autor, data.

**RF-002 — Agendamento:**

- Entradas do formulário: serviço (apenas disponíveis), atendente (opcional — "Todos"), data (não pode ser passada), horário (slot calculado dinamicamente).
- Dados preservados em `sessionStorage` durante fluxo de login intermediário (chave `booking_draft`).
- `appointments`: armazena `price_at_booking` (snapshot do preço no momento da reserva).

**RF-003 — Gestão:**

- Serviço: nome, descrição, valor, duração (minutos), status, atendentes habilitados (N:N via `service_attendants`), fotos (máx. 3 no Supabase Storage).
- Agendamento manual ("fantasma"): nome da pessoa, serviço, data, horário, valor — `is_ghost = true`, sem criar usuário.
- Expediente: por atendente, por dia da semana — presença, horário início/fim, pausa início/fim (`attendant_schedules`).
- Cliente: nome, e-mail, telefone, `blocked`, `active`.
- Funcionário: nome, e-mail, senha (definida pela proprietária), telefone — cargo fixo `Atendente`.

**RF-004 — Autenticação:**

- Cadastro: nome, e-mail, telefone (mínimo 10 dígitos com DDD), senha + confirmação.
- Login: e-mail (lowercase) + senha → JWT em `localStorage`.
- Recuperação: e-mail → link mágico Supabase Auth → nova senha.

### 2.3 Restrições

| ID     | Restrição                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| RE-001 | Agendamento bloqueado atomicamente no banco desde o status `Pendente` (RPC com `SELECT FOR UPDATE`), prevenindo race condition. |
| RE-002 | Cancelamento permitido apenas até **1 hora antes** do horário agendado; após esse prazo, bloqueado pelo sistema.                |
| RE-003 | Cliente com `blocked = true` não pode criar nenhum agendamento; verificação feita no servidor.                                  |
| RE-004 | Serviço pode ter no máximo **3 fotos**; a quarta tentativa de upload é bloqueada com mensagem.                                  |
| RE-005 | Avaliação vinculada ao `appointment_id` (UNIQUE em `reviews`) — um agendamento concluído gera no máximo uma avaliação.          |
| RE-006 | Avaliação só pode ser criada a partir de agendamentos com status `Concluído`, exclusivamente via "Meus Agendamentos".           |
| RE-007 | Popup de agradecimento exibido no máximo **uma vez por sessão**, mesmo com múltiplos atendimentos não avaliados.                |
| RE-008 | O formulário de agendamento **não** calcula disponibilidade no frontend — consulta view/função do Supabase.                     |
| RE-009 | Dados do formulário de agendamento **nunca** incluem informação sensível no `sessionStorage`.                                   |
| RE-010 | Redirect pós-login aceita apenas caminhos relativos do próprio domínio (sem open redirect).                                     |
| RE-011 | Senha nunca armazenada em texto puro; hash `argon2` via Supabase Auth.                                                          |
| RE-012 | Usuário com `active = false` recebe o mesmo erro de credencial inválida (`401`) sem revelar o motivo.                           |
| RE-013 | Submódulos Clientes e Funcionários não são renderizados no DOM para usuários sem `isMainSystem = true`.                         |
| RE-014 | Exclusão de funcionário preserva agendamentos históricos (`attendant_id` vira `NULL` via `ON DELETE SET NULL`).                 |
| RE-015 | O cálculo de slots considera a **duração total do serviço**: um serviço de 90 min às `11:00` bloqueia até `12:30`.              |

### 2.4 Fluxos críticos e casos especiais

**Fluxo "Todos os atendentes" (RF-002.10 / RF-003.5):**

- Agendamento `Pendente` fica visível para todos os atendentes aptos e livres naquele horário.
- O primeiro atendente a clicar em `Aprovar` assume e o status muda para `Agendado`.
- Se dois atendentes clicarem simultaneamente, apenas o primeiro é vinculado; o segundo vê o agendamento já assumido.

**Fluxo de preservação de estado no agendamento (RF-002.7):**

1. Visitante preenche formulário → clica `Agendar` → popup de login.
2. Dados salvos em `sessionStorage` (`booking_draft`).
3. Usuário faz login (ou cadastro) → redirecionado para `/agendamento?redirect=...`.
4. Formulário restaurado automaticamente com os dados preservados.
5. `booking_draft` limpo após agendamento bem-sucedido.

**Agendamento manual / "fantasma" (RF-003.6):**

- Criado diretamente com status `Agendado` (sem passar por `Pendente`).
- Bloqueia o slot na agenda do atendente sem criar conta de usuário.
- `is_ghost = true`; `ghost_client_name` armazena o nome informado.
- Não aparece em nenhuma lista de cliente.

**Popup de agradecimento (RF-001.7):**

- Exibido apenas após restauração do token (evitar flash).
- Uma vez por sessão, independente de quantos atendimentos estão pendentes de avaliação.
- Lista todos os atendimentos não avaliados no mesmo popup.

**Status de agendamento — máquina de estados:**

```
Pendente ──→ Agendado ──→ Concluído
Pendente ──→ Não agendado (horário indisponível)   [recusado pelo atendente]
Pendente ──→ Cancelado                              [cliente cancela, > 1h antes]
Agendado ──→ Cancelado                              [cliente cancela, > 1h antes]
Agendado (manual/fantasma) criado diretamente       [is_ghost = true]
```

**Exibição de serviços indisponíveis:**

- Aparecem no catálogo com badge `Indisponível`.
- Botão `Agendar` fica desabilitado — não são filtrados do select em `/agendamento`.
- O select de serviços em `/agendamento` lista **apenas** serviços com status `disponível`.

### 2.5 Comportamento atual

O sistema **não existe ainda**; há apenas um protótipo HTML/CSS/JS estático em `protitipo/` com dados fictícios (mock-data.js), sem backend nem autenticação real. O discovery parte do zero para a construção do sistema com React + Supabase.

---

## 3. Dúvidas

As dúvidas estão classificadas em duas categorias: **✅ Confirmado** (inferido com segurança dos RFs) e **❓ Pendente** (precisa de resposta antes do SDD).

---

### 3.1 ✅ Confirmado (inferido dos RFs)

| #    | Afirmação confirmada                                                                                                                                                                                                                                                                                                                     | Fonte                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| C-01 | Cadastro público é exclusivo para clientes; atendentes são criados apenas pela proprietária via Gestão > Funcionários.                                                                                                                                                                                                                   | RF-003.9/10                       |
| C-02 | O token JWT é armazenado em `localStorage` (decisão consciente com custo de XSS a ser documentado em `docs/decision-log.md`).                                                                                                                                                                                                            | RF-004 RN-004.5                   |
| C-03 | Serviços indisponíveis aparecem no catálogo mas o botão `Agendar` fica desabilitado; fora do select de `/agendamento`.                                                                                                                                                                                                                   | RF-001 RN-001.2                   |
| C-04 | Avaliação criada exclusivamente via "Meus Agendamentos"; tela de detalhes apenas exibe e permite editar/excluir a própria.                                                                                                                                                                                                               | RF-001.6 / RF-002.14              |
| C-05 | A exclusão de funcionário não apaga agendamentos históricos — `attendant_id` fica `NULL` (`ON DELETE SET NULL`).                                                                                                                                                                                                                         | RF-003 RN-003.7                   |
| C-06 | Agendamento fantasma é criado com status `Agendado` diretamente, sem passar por `Pendente`.                                                                                                                                                                                                                                              | RF-003 RN-003.10                  |
| C-07 | `price_at_booking` é copiado de `services.price` no momento em que o agendamento é criado (status `Pendente`).                                                                                                                                                                                                                           | RF-002 modelo de dados            |
| C-08 | O popup de agradecimento lista **todos** os atendimentos pendentes de avaliação, mas é exibido no máximo uma vez por sessão.                                                                                                                                                                                                             | RF-001 RN-001.7                   |
| C-09 | A propriedade `isMainSystem` implica `isSystem`; a proprietária tem todos os poderes de atendente + extras.                                                                                                                                                                                                                              | RF-003.1                          |
| C-10 | O cálculo de slots disponíveis é feito no servidor (view/RPC Supabase); o frontend apenas renderiza o resultado.                                                                                                                                                                                                                         | RF-002.5 / nota de impl.          |
| C-11 | A granularidade mínima de slot é determinada pela duração do serviço; não há intervalo fixo entre atendimentos (removido do escopo).                                                                                                                                                                                                     | RF-002.13 fora escopo             |
| C-12 | O redirect após login é passado como query param `/login?redirect=/agendamento` e validado (apenas caminhos relativos).                                                                                                                                                                                                                  | RF-002.7 / RF-004 RN-004.7        |
| C-13 | A mensagem de erro de credencial inválida é sempre `"E-mail ou senha inválidos."` nos três casos (e-mail inexistente, senha errada, `active = false`).                                                                                                                                                                                   | RF-004 RN-004.4                   |
| C-14 | A remoção de foto de serviço (botão `X`) deve deletar o arquivo do Supabase Storage imediatamente ou na próxima gravação; comportamento deve ser documentado.                                                                                                                                                                            | RF-003 RN-003.6                   |
| C-15 | A tela `/agendamento` só exibe a interface de seleção de horários se for acessada via botão `Agendar` de um card/detalhe de serviço (passando `service_id` como query param). Acesso direto sem `service_id` redireciona para a tela de catálogo (`/`).                                                                                  | RF-002.1                          |
| C-16 | O formulário de agendamento tem estrutura **filter-first**: campos de filtro (Serviço, Atendente, Data) + botão "Buscar horários"; os slots só aparecem **após** clicar no botão.                                                                                                                                                        | RF-002 (redefinido)               |
| C-17 | Quando "Todos os atendentes" é selecionado, o resultado exibe **um container por atendente** com os slots disponíveis de cada um. Se atendente específico, exibe apenas o container daquele atendente.                                                                                                                                   | RF-002 (redefinido)               |
| C-18 | Os slots **não têm intervalo fixo** — se adaptam à duração do serviço. Um slot mostra o intervalo completo (ex.: `08:00 – 09:20` para serviço de 1h20). Um slot só é disponível se a duração inteira cabe sem sobreposição com agendamentos existentes.                                                                                  | RF-002 (redefinido)               |
| C-19 | Conflito de slot: se há agendamento das 08:00–09:00 e outro das 09:30–10:30, um serviço de 1h20 iniciando às 09:00 (terminaria 10:20) **não é disponível** pois sobrepõe com o de 09:30. O slot é exibido desabilitado.                                                                                                                  | RF-002 (redefinido)               |
| C-20 | O **intervalo base para geração dos horários de início** = duração do serviço selecionado. Exemplo: serviço 1h20 → candidatos gerados em 08:00, 09:20, 10:40, 12:00… a partir do início do expediente. Cada candidato é verificado contra agendamentos existentes.                                                                       | RF-002 (redefinido P-01a)         |
| C-21 | O campo **Serviço é obrigatório** para executar a busca. Não é possível clicar em "Buscar horários" sem um serviço selecionado. O serviço define a duração usada no cálculo dos slots.                                                                                                                                                   | RF-002 (redefinido)               |
| C-22 | O horário de almoço (`break_start`/`break_end`) em `attendant_schedules` é uma **preferência soft** — NÃO bloqueia automaticamente slots nesse período. Clientes ainda conseguem marcar horários que coincidam com o almoço do atendente.                                                                                                | RF-003.7 (redefinido)             |
| C-23 | Quando um agendamento invade o horário de almoço do atendente, o atendente pode **Recusar** o agendamento via Gestão > Agendamentos. Esta é a forma prevista de lidar com esse tipo de conflito.                                                                                                                                         | RF-003.5                          |
| C-24 | **"Ficar indisponível"** (`is_available = false` no expediente, ou toggle de dia) é um estado que remove **toda** a disponibilidade do atendente naquele dia. Não deve ser usado somente para bloquear o almoço — para isso, o atendente usa `Recusar` no agendamento específico.                                                        | RF-003.7 (redefinido)             |
| C-25 | Solicitações `Pendente` para "Todos os atendentes" são exibidas na fila da **mais antiga para a mais recente** na visão dos atendentes em Gestão > Agendamentos.                                                                                                                                                                         | RF-003.4 (redefinido)             |
| C-26 | Se a data/hora da solicitação `Pendente` para "Todos os atendentes" expirar (passou o dia e o horário solicitado) sem nenhum atendente aceitar, o sistema **recusa automaticamente** e muda o status para `Não agendado (horário indisponível)`. O cliente é notificado com mensagem pedindo para tentar novamente ou entrar em contato. | RF-002 / RF-003 (redefinido P-02) |
| C-27 | Quando um atendente recusa uma solicitação `Pendente` para "Todos os atendentes", ela **some apenas para ele** — continua visível para os demais atendentes aptos. O cliente só é notificado quando **todos** os atendentes recusarem (ou quando a solicitação expirar).                                                                 | RF-003.5 (redefinido P-03)        |
| C-28 | Nenhuma das telas de listagem (Meus Agendamentos, Gestão > Agendamentos, Gestão > Clientes) tem **paginação** na versão atual — carregamento completo, pois o volume esperado é pequeno.                                                                                                                                                 | RF-002/RF-003 (P-04)              |
| C-29 | Agendamento manual ("fantasma") é **sempre associado a um atendente específico** (`attendant_id` obrigatório). Quando o atendente cria, o agendamento é vinculado a ele mesmo. Quando o proprietário cria, ele escolhe o atendente. O proprietário também pode reatribuir um agendamento fantasma a outro atendente.                     | RF-003.6 (redefinido P-05)        |
| C-30 | Serviço pode ser excluído **apenas se não tiver agendamentos com status `Agendado`**. Se existir algum, a exclusão é bloqueada com mensagem. O atendente deve inativar o serviço (status `Indisponível`) antes de excluir para evitar novos agendamentos enquanto ainda há atendimentos confirmados.                                     | RF-003.2/3 (P-06)                 |
| C-31 | Cliente **não pode ser excluído** se tiver agendamentos com status `Agendado`. Pode ser excluído se tiver apenas agendamentos `Pendente` ou `Concluído`. A exclusão é **definitiva (hard delete)** — sem recuperação, novo cadastro necessário.                                                                                          | RF-003.8 (P-07)                   |
| C-32 | Após exclusão de qualquer usuário (cliente ou atendente), registros históricos de agendamentos vinculados **permanecem no banco** com `user_id`/`attendant_id = NULL`. Esses registros podem ser excluídos manualmente pelo proprietário posteriormente.                                                                                 | RF-003 (P-07)                     |
| C-33 | Tamanho máximo por arquivo de foto de serviço: **5 MB** (escolha da equipe de desenvolvimento; configurado no bucket do Supabase Storage e validado no frontend antes do upload).                                                                                                                                                        | RF-003.3 (P-08)                   |
| C-34 | O proprietário (`isMainSystem = true`) também é atendente — pode estar em `service_attendants`, ter `attendant_schedules` e aparecer no select de atendentes na tela de agendamento.                                                                                                                                                     | RF-003 (P-09)                     |
| C-35 | Os dados do salão (nome, foto comercial, endereço, horários de funcionamento) serão **estáticos no código-fonte** — sem tabela `salon_info` no banco. Alterações requerem contato com a equipe de desenvolvimento. A tabela `salon_info` e o endpoint `GET /rest/v1/salon_info` são **removidos** do projeto.                            | RF-001.3 (P-10/P-18)              |
| C-36 | A foto comercial na seção Hero é a foto da proprietária e é um **asset estático** — pode ser substituída pela equipe de desenvolvimento quando solicitado.                                                                                                                                                                               | RF-001.3 (P-14)                   |
| C-37 | Quando o expediente do atendente não está configurado (`attendant_schedules` inexistente ou `is_available = false`), o sistema **não exibe nenhum slot** para aquele atendente naquela data.                                                                                                                                             | RF-002/RF-003 (P-15)              |
| C-38 | O proprietário pode editar o expediente e disponibilidade de **qualquer atendente** (não apenas o próprio) via Gestão > Expediente. O atendente edita apenas o próprio expediente.                                                                                                                                                       | RF-003.7 (P-15)                   |
| C-39 | O proprietário pode alterar o status de disponibilidade de um atendente (disponível/indisponível para um dia) diretamente via Gestão > Expediente — sem precisar que o atendente faça isso.                                                                                                                                              | RF-003.7 (P-15)                   |
| C-40 | O proprietário pode **cancelar agendamentos** (`Pendente` ou `Agendado`) em nome de qualquer cliente, via Gestão > Agendamentos.                                                                                                                                                                                                         | RF-003.5 (P-17)                   |
| C-41 | P-11 (perfil do atendente), P-12 (perfil do cliente), P-13 (notificações email/WhatsApp), P-16 (filtro em Meus Agendamentos) são funcionalidades futuras agrupadas em **RF-005**.                                                                                                                                                        | RF-005 (futuro)                   |

---

### 3.2 ❓ Pendente (precisa de resposta para o SDD)

#### Bloco A — Agendamento e disponibilidade

> **P-01 — RESOLVIDO** → ver C-15 a C-19 e C-20 a C-24 na seção Confirmado.
> **P-02 — RESOLVIDO** → ver C-26 na seção Confirmado.
> **P-03 — RESOLVIDO** → ver C-27 na seção Confirmado.
> **P-04 — RESOLVIDO** → ver C-28 na seção Confirmado.
> **P-05 — RESOLVIDO** → ver C-29 na seção Confirmado.

> **P-06 — RESOLVIDO** → ver C-30 na seção Confirmado.
> **P-07 — RESOLVIDO** → ver C-31 e C-32 na seção Confirmado.
> **P-08 — RESOLVIDO** → ver C-33 na seção Confirmado (5 MB).
> **P-09 — RESOLVIDO** → ver C-34 na seção Confirmado.
> **P-10 — RESOLVIDO** → ver C-35 na seção Confirmado (salon_info estático, sem tabela).
> **P-11 — MOVIDO para RF-005** → perfil do atendente será tratado em RF-005.
> **P-12 — MOVIDO para RF-005** → perfil do cliente será tratado em RF-005.
> **P-13 — MOVIDO para RF-005** → notificações serão tratadas em RF-005.
> **P-14 — RESOLVIDO** → ver C-36 na seção Confirmado.
> **P-15 — RESOLVIDO** → ver C-37, C-38, C-39 na seção Confirmado.
> **P-16 — MOVIDO para RF-005** → filtro em Meus Agendamentos será tratado em RF-005.
> **P-17 — RESOLVIDO** → ver C-40 na seção Confirmado.
> **P-18 — RESOLVIDO** → ver C-35 na seção Confirmado (salon_info removido do banco; dados são estáticos).

---

### 3.3 Decisões técnicas a registrar em `docs/decision-log.md`

As seguintes decisões foram tomadas nos RFs e precisam ser formalmente registradas no decision log antes de iniciar o SDD:

1. **JWT em `localStorage`** — decisão consciente; documentar exposição a XSS e mitigações adotadas (RF-004 RN-004.5).
2. **Atomicidade via `SELECT FOR UPDATE`** — escolha de implementação do RPC `create_appointment`; alternativas (Optimistic Locking, Serializable transactions) devem ser comparadas.
3. **Remoção de foto do Storage no `X`** — definir se é imediata ou na próxima gravação; documentar o comportamento escolhido (RF-003 RN-003.6).
4. **Trigger `on_auth_user_created`** — responsável por criar o registro em `public.users`; documentar por que é trigger (e não frontend) para garantir consistência.
5. **`ON DELETE SET NULL` em `attendant_id`** — impacto na integridade de relatórios históricos; alternativa seria `ON DELETE RESTRICT`.
