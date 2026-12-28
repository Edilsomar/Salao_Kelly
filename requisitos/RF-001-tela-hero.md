# RF-001 — Tela Hero (Início), Catálogo e Detalhes de Serviços

| Campo        | Valor                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ID           | RF-001                                                                                                                                                           |
| Tipo         | Funcional                                                                                                                                                        |
| Quem executa | Equipe de desenvolvimento                                                                                                                                        |
| Depende de   | RF-004 (para exibição condicional do header e permissões de avaliação)                                                                                           |
| Produto      | Sistema de Agendamento — Salão                                                                                                                                   |
| Entregável   | Tela pública inicial com header responsivo, apresentação do estabelecimento, catálogo de serviços em cards e tela de detalhes de serviço com avaliações listadas |

## 1. Objetivo

Entregar a tela principal pública do sistema — a **Tela Hero (Início)** — que serve como vitrine digital do salão. Qualquer visitante, sem necessidade de login, pode ver as informações do estabelecimento, navegar pelo catálogo de serviços e consultar os detalhes de cada serviço. O login é exigido apenas para ações protegidas (agendar, criar/editar/excluir avaliação). Esta tela é o ponto de entrada e a identidade visual do produto.

## 2. História de usuário

Como visitante ou cliente do salão, quero acessar o site e ver as informações do estabelecimento e os serviços disponíveis sem precisar de login, para que eu possa conhecer o salão, consultar detalhes e decidir se quero agendar um atendimento.

## 3. Requisitos funcionais

Cada linha abaixo é uma entrega independente, revisável e testável, na ordem em que deve ser construída.

RF-001.1: **Cabeçalho — versão Desktop** — criar o `header` fixo com logo do salão no lado esquerdo seguido dos itens de navegação principais. Itens de exibição condicional: `Início` (sempre visível), `Agendamento` (sempre visível), `Meus Agendamentos` (visível apenas quando o usuário está autenticado), `Gestão` (visível exclusivamente quando `isSystem = true` ou `isMainSystem = true`). No lado direito: botão **`Entrar`** quando não autenticado; nome do usuário + botão **`Sair`** quando autenticado. A lista de itens de navegação deve ser orientada a dados (`core/navigation`), de forma que cada feature futura apenas registre o seu item sem alterar o componente do header.

RF-001.2: **Cabeçalho — versão Mobile** — no breakpoint de tela menor (`< 768px`), substituir o layout desktop por: ícone de menu hambúrguer no lado esquerdo (ao clicar/acionar, abre painel lateral/drawer com os mesmos itens de navegação, respeitando as mesmas regras de visibilidade do desktop); logo do salão no centro; nome do usuário no lado direito (quando autenticado). O drawer deve ser fechável por clique fora da área ou por tecla `Esc`.

RF-001.3: **Apresentação do Estabelecimento** — exibir, na seção principal da rota `/`, foto comercial da proprietária (`assets/images/kelly-foto-comercial.jpg`), endereço completo e dias/horários de atendimento. Os dados são **estáticos no código-fonte** — sem tabela de banco de dados. Alterações (endereço, horários, foto) requerem contato com a equipe de desenvolvimento. Os dados são públicos, sem necessidade de autenticação.

RF-001.4: **Listagem de Serviços (Cards Compactos)** — exibir, abaixo da apresentação do estabelecimento, todos os serviços cadastrados em cards. Cada card deve conter: foto principal do serviço; nome do serviço; descrição encurtada (limitada a ~100 caracteres com reticências); valor (preço formatado em R$); duração do serviço; badge de status exibindo **`Disponível`** (verde) ou **`Indisponível`** (cinza/vermelho); botão **`Agendar`** (redireciona para a rota `/agendamento`). Todos os serviços são exibidos publicamente, independentemente do status.

RF-001.5: **Tela de Detalhes do Serviço** — ao clicar em um card compacto, navegar para a rota `/servicos/:id` exibindo: galeria com até 3 fotos (se cadastradas); nome completo do serviço; descrição completa; valor e duração; badge de status; botão **`Agendar`** (mesmo comportamento do card compacto: redireciona para `/agendamento`); seção de listagem de avaliações do serviço (nota de 1 a 5 estrelas + comentário + nome do autor + data).

RF-001.6: **Exibição e Gestão de Avaliações na Tela de Detalhes** — listar as avaliações já publicadas do serviço para qualquer visitante. Para o usuário autenticado que for o autor de uma avaliação, exibir botões de ação **`Editar`** e **`Excluir`** apenas no próprio comentário. Ao clicar em **`Excluir`**, exibir obrigatoriamente uma caixa de diálogo de confirmação antes de remover. A edição abre formulário com os dados preenchidos (nota + comentário). **Não deve existir** formulário de nova avaliação nesta tela; a criação ocorre exclusivamente em `Meus Agendamentos` (RF-002).

RF-001.7: **Popup de Agradecimento e Pedido de Avaliação** — ao abrir o site, se o usuário autenticado possuir algum agendamento com status **`Concluído`** que ainda não foi avaliado, exibir automaticamente um popup com mensagem de agradecimento pela visita e pedido para avaliar o serviço, com link/botão que direciona para `Meus Agendamentos` na entrada correspondente.

## 4. Regras de negócio

RN-001.1: O acesso à tela Hero (`/`), ao catálogo de serviços e à tela de detalhes (`/servicos/:id`) é **público** — não exige autenticação. As avaliações listadas são visíveis para qualquer visitante.

RN-001.2: O badge de status do serviço é apenas informativo na tela de listagem e detalhes. Mesmo serviços com status **`Indisponível`** aparecem no catálogo, porém o botão `Agendar` fica desabilitado para serviços indisponíveis (o usuário vê a condição pelo badge).

RN-001.3: Somente clientes com agendamento de status **`Concluído`** naquele serviço podem criar uma nova avaliação. A criação ocorre exclusivamente via `Meus Agendamentos` (RF-002); a tela de detalhes apenas exibe e permite editar/excluir avaliações já existentes do próprio usuário.

RN-001.4: Cada avaliação tem nota de **1 a 5 estrelas** (inteiro) e campo de comentário (texto). Não é possível avaliar o mesmo serviço mais de uma vez através do mesmo agendamento; ao tentar uma segunda avaliação pelo mesmo agendamento concluído, bloquear com mensagem adequada.

RN-001.5: A exclusão de uma avaliação é irreversível. Requer confirmação em caixa de diálogo antes de executar.

RN-001.6: O status de um serviço (**`Disponível`** / **`Indisponível`**) é gerenciado exclusivamente pelo módulo `Gestão` (RF-003); a tela Hero apenas reflete o estado atual.

RN-001.7: O popup de agradecimento/avaliação é exibido no máximo uma vez por sessão, mesmo que haja múltiplos atendimentos concluídos não avaliados. O popup lista todos os atendimentos pendentes de avaliação.

RN-001.8: O menu de navegação é definido por uma lista de itens (`rótulo`, `rota`, `condição de visibilidade`) registrados em `core/navigation`; o componente do header consome essa lista sem conhecer as features individualmente.

## 5. Fluxo de referência

1. O visitante acessa `http://localhost:5173` (ou endereço de produção).
2. O sistema exibe a tela Hero com as informações do salão e o catálogo de serviços.
3. O visitante navega pelos cards; ao clicar em um card, vai para `/servicos/:id`.
4. Na tela de detalhes, pode ler a descrição completa, ver as fotos e ler as avaliações de outros clientes.
5. Ao clicar em **`Agendar`** (card ou tela de detalhes), é redirecionado para `/agendamento` (RF-002).
6. Se autenticado e com atendimento concluído não avaliado, ao abrir o site vê o popup de agradecimento.
7. O usuário autenticado pode editar ou excluir a própria avaliação diretamente na tela de detalhes do serviço.

## 6. Contrato da API (Supabase / Edge Functions ou REST)

> **Nota:** os dados do salão (nome, foto, endereço, horários) são **estáticos no código** — não há endpoint de API para `salon_info`.

| Método | Rota / Consulta                          | Autenticação | Sucesso                    | Erros                               |
| ------ | ---------------------------------------- | ------------ | -------------------------- | ----------------------------------- |
| GET    | `GET /rest/v1/services`                  | Não          | `200` lista de serviços    | —                                   |
| GET    | `GET /rest/v1/services?id=eq.:id`        | Não          | `200` serviço específico   | `404`                               |
| GET    | `GET /rest/v1/reviews?service_id=eq.:id` | Não          | `200` lista de avaliações  | —                                   |
| PATCH  | `PATCH /rest/v1/reviews?id=eq.:id`       | Bearer       | `200` avaliação atualizada | `401 unauthorized`; `403 forbidden` |
| DELETE | `DELETE /rest/v1/reviews?id=eq.:id`      | Bearer       | `204`                      | `401 unauthorized`; `403 forbidden` |

> As políticas de Row Level Security (RLS) do Supabase garantem que `PATCH` e `DELETE` em `reviews` só funcionem para o próprio autor da avaliação.

## 7. Modelo de dados

> **Nota:** não há tabela `salon_info` — os dados do salão são estáticos no código. O único arquivo de asset relevante é `assets/images/kelly-foto-comercial.jpg`.

Tabela `services`

| Campo                      | Tipo                             | Regra                       |
| -------------------------- | -------------------------------- | --------------------------- |
| `id`                       | uuid, chave primária             | Identificador do serviço    |
| `name`                     | texto, 3–100 caracteres          | Nome do serviço             |
| `description`              | texto                            | Descrição completa          |
| `price`                    | decimal                          | Valor em R$                 |
| `duration_minutes`         | inteiro                          | Duração em minutos          |
| `status`                   | enum: `available`, `unavailable` | Padrão `available`          |
| `photos`                   | text[], máx. 3 itens             | URLs das fotos (máx. 3)     |
| `created_at`, `updated_at` | data/hora UTC                    | Preenchidos automaticamente |

Tabela `service_attendants` (relação N:N serviços ↔ atendentes)

| Campo          | Tipo                     | Regra                      |
| -------------- | ------------------------ | -------------------------- |
| `service_id`   | uuid, FK → `services.id` | —                          |
| `attendant_id` | uuid, FK → `users.id`    | Deve ter `isSystem = true` |

Tabela `reviews`

| Campo                      | Tipo                         | Regra                                        |
| -------------------------- | ---------------------------- | -------------------------------------------- |
| `id`                       | uuid, chave primária         | —                                            |
| `service_id`               | uuid, FK → `services.id`     | Serviço avaliado                             |
| `appointment_id`           | uuid, FK → `appointments.id` | Agendamento que originou a avaliação (único) |
| `user_id`                  | uuid, FK → `users.id`        | Autor da avaliação                           |
| `rating`                   | inteiro, 1–5                 | Nota obrigatória                             |
| `comment`                  | texto                        | Comentário opcional                          |
| `created_at`, `updated_at` | data/hora UTC                | Preenchidos automaticamente                  |

> `appointment_id` é único em `reviews`: garante que um agendamento concluído gera no máximo uma avaliação.

## 8. Telas e textos

Rotas React: `/` (Tela Hero — Início), `/servicos/:id` (Detalhes do serviço).

**Header (desktop):** logo + nav `aria-label="Menu principal"` com itens condicionais + lado direito com `Entrar` ou `{nome} / Sair`.

**Header (mobile):** botão hambúrguer `aria-label="Abrir menu"` + logo centralizada + nome do usuário (quando logado). Drawer com `aria-label="Menu de navegação"`.

**Tela Hero:**

- Seção de apresentação do estabelecimento: foto, nome do salão, endereço, horários de atendimento.
- Seção de serviços: `<h2>` "Nossos Serviços". Cards com foto, nome, descrição (encurtada), preço (`R$ {valor}`), duração (`{X} min`), badge `Disponível` / `Indisponível`, botão `Agendar`.

**Tela de Detalhes do Serviço (`/servicos/:id`):**

- `<h1>`: nome do serviço.
- Galeria de fotos (até 3).
- Descrição completa, preço e duração.
- Badge de status.
- Botão `Agendar`.
- Seção de avaliações: `<h2>` "Avaliações". Para cada avaliação: nome do autor, data, estrelas (1–5), comentário. Para o próprio autor: botões `Editar` e `Excluir`.
- Mensagem quando não há avaliações: "Seja o primeiro a avaliar este serviço."

**Popup de agradecimento:** "Obrigado pela sua visita! Que tal avaliar o serviço que você realizou? Sua opinião é muito importante para nós." — com botão `Avaliar agora` (leva a `Meus Agendamentos`) e botão `Mais tarde`.

**Caixa de diálogo de exclusão de avaliação:** "Tem certeza que deseja excluir sua avaliação? Esta ação não pode ser desfeita." — botões `Cancelar` e `Excluir`.

Título do documento: `"Início — {Nome do Salão}"`, `"{Nome do Serviço} — {Nome do Salão}"`.

## 9. Acessibilidade

- O header é navegável apenas por teclado; o drawer mobile abre/fecha com `Enter`/`Esc` e retorna o foco ao botão hambúrguer ao fechar.
- Cada card de serviço tem `aria-label` descritivo incluindo nome e status.
- O badge de status usa texto, não apenas cor: nunca indicado só por cor.
- As estrelas de avaliação usam `role="img"` com `aria-label` (ex.: `"4 de 5 estrelas"`).
- O popup de avaliação é uma `role="dialog"` com `aria-modal="true"` e foco preso dentro enquanto aberto; fecha com `Esc`.
- A caixa de diálogo de confirmação de exclusão segue o mesmo padrão de dialog modal.
- Imagens de serviço possuem `alt` descritivo.

## 10. Critérios de aceite

| ID        | Dado / Quando / Então                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA-001-01 | **Dado** qualquer visitante sem login, **quando** acessa `/`, **então** vê as informações do salão e o catálogo de serviços sem ser redirecionado para login.                         |
| CA-001-02 | **Dado** o catálogo de serviços, **quando** exibido, **então** cada card mostra foto, nome, descrição encurtada, preço, duração e badge de status correto.                            |
| CA-001-03 | **Dado** um serviço com status `Indisponível`, **quando** o card é exibido, **então** o badge mostra `Indisponível` e o botão `Agendar` está desabilitado.                            |
| CA-001-04 | **Dado** um visitante, **quando** clica em um card de serviço, **então** é levado para `/servicos/:id` com galeria, descrição completa e lista de avaliações.                         |
| CA-001-05 | **Dado** o header em desktop, **quando** o usuário não está logado, **então** mostra botão `Entrar` e não exibe `Meus Agendamentos` nem `Gestão`.                                     |
| CA-001-06 | **Dado** o header em desktop, **quando** o usuário está logado como cliente comum, **então** mostra nome do usuário, botão `Sair` e item `Meus Agendamentos`; não mostra `Gestão`.    |
| CA-001-07 | **Dado** o header em desktop, **quando** o usuário tem `isSystem = true`, **então** o item `Gestão` aparece no menu.                                                                  |
| CA-001-08 | **Dado** tela mobile (`< 768px`), **quando** o usuário aciona o hambúrguer, **então** o drawer abre com todos os itens de navegação aplicáveis ao perfil do usuário.                  |
| CA-001-09 | **Dado** um usuário logado que é autor de uma avaliação, **quando** visualiza a tela de detalhes do serviço, **então** vê os botões `Editar` e `Excluir` apenas na própria avaliação. |
| CA-001-10 | **Dado** um usuário logado tentando excluir a própria avaliação, **quando** clica em `Excluir`, **então** uma caixa de diálogo de confirmação é exibida antes de qualquer ação.       |
| CA-001-11 | **Dado** um cliente com atendimento `Concluído` não avaliado, **quando** abre o site, **então** o popup de agradecimento é exibido automaticamente.                                   |
| CA-001-12 | **Dado** o popup de agradecimento, **quando** o usuário clica em `Mais tarde`, **então** o popup fecha e não reaparece na mesma sessão.                                               |
| CA-001-13 | **Dado** qualquer tela, **quando** inspecionada em escala de cinza, **então** todos os estados (disponível, indisponível, estrelas) continuam identificáveis por texto ou forma.      |

## 11. Testes esperados (mínimo)

- **Frontend (Vitest + Testing Library):**
  - Header renderiza itens corretos para cada perfil (visitante, cliente, atendente, proprietário);
  - Card de serviço exibe todos os campos;
  - Botão `Agendar` desabilitado para serviço `Indisponível`;
  - Tela de detalhes exibe avaliações;
  - Botões `Editar`/`Excluir` aparecem apenas para o próprio autor;
  - Caixa de diálogo de exclusão é exibida ao clicar em `Excluir`;
  - Popup de agradecimento aparece quando há atendimento concluído não avaliado;
  - Popup não reaparece na mesma sessão após `Mais tarde`;
  - Drawer mobile abre e fecha corretamente;
  - Título da página correto por rota.
- **Execução real:** roteiro manual verificando fluxo completo no navegador sem erros no console.

## 12. Notas de implementação (armadilhas conhecidas)

- O menu orientado a dados (`core/navigation`) deve ser a **única** fonte de verdade dos itens; o componente `Header` não deve conter `if (isSystem)` explícitos — a condição de visibilidade fica registrada no item de navegação.
- As fotos de serviço são armazenadas no **Supabase Storage**; o componente deve lidar com a ausência de fotos (exibindo placeholder).
- A galeria de até 3 fotos na tela de detalhes não deve quebrar quando o serviço tem 0, 1 ou 2 fotos.
- O popup de agradecimento deve ser exibido apenas após a sessão ser restaurada (não antes de confirmar o token), para evitar flash de conteúdo indevido.
- O badge de status deve usar classes CSS semânticas, não apenas cores inline; garante que a troca de tema/modo de alto contraste funcione.
- Imagens devem ter dimensões fixas e `object-fit: cover` para evitar layout shift (CLS).

## 13. Fora de escopo

Edição dos dados do estabelecimento pela interface (previsto para versão futura no `RF-003`), cadastro de novos serviços (RF-003), criação de nova avaliação nesta tela (exclusivo em `Meus Agendamentos`/RF-002), autenticação (RF-004), agendamento (RF-002), painel de gestão (RF-003), internacionalização, notificações push.

## 14. Definition of Done

- [ ] Tela Hero pública exibindo dados do salão e catálogo de serviços sem login.
- [ ] Header responsivo (desktop e mobile) com itens condicionais funcionando corretamente para cada perfil.
- [ ] Tela de detalhes do serviço exibindo galeria, descrição completa e avaliações.
- [ ] Botão `Agendar` desabilitado para serviços indisponíveis.
- [ ] Avaliações: listagem pública, edição/exclusão exclusivas do próprio autor, caixa de confirmação antes de excluir.
- [ ] Popup de agradecimento exibido corretamente para clientes com atendimento concluído não avaliado.
- [ ] Testes mínimos de frontend passando.
- [ ] Nenhum erro no console do navegador no fluxo principal.
- [ ] Todos os estados identificáveis sem depender exclusivamente de cor.
