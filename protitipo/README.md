# Kelly-Care — Protótipo

Protótipo navegável do sistema de agendamento Kelly-Care. Todos os dados são mockados e persistidos no `localStorage` do navegador.

## Como rodar

Abra `index.html` diretamente no navegador, ou use um servidor local:

```bash
# Com Python
python -m http.server 8080

# Com Node.js (npx)
npx serve .
```

Acesse: `http://localhost:8080`

---

## Credenciais de teste

| Perfil          | E-mail                   | Senha    |
| --------------- | ------------------------ | -------- |
| 👤 Cliente      | `cliente@email.com`      | `123456` |
| 💼 Atendente    | `atendente@email.com`    | `123456` |
| 💼 Atendente 2  | `carlos@kellysalao.com`  | `123456` |
| 👑 Proprietária | `proprietaria@email.com` | `123456` |
| 🚫 Bloqueada    | `bia@email.com`          | `123456` |

---

## Páginas e fluxos

| Página               | URL                              | Acesso                         |
| -------------------- | -------------------------------- | ------------------------------ |
| Vitrine / Catálogo   | `index.html`                     | Público                        |
| Detalhe do serviço   | `servico.html?id=s1`             | Público                        |
| Agendamento          | `agendamento.html?service_id=s1` | Público (agendar requer login) |
| Meus Agendamentos    | `meus-agendamentos.html`         | Clientes                       |
| Login                | `login.html`                     | Público                        |
| Cadastro             | `cadastro.html`                  | Público                        |
| Meu Perfil (cliente) | `meu-perfil.html`                | Clientes                       |
| Gestão               | `gestao.html`                    | Atendentes / Proprietária      |

---

## Fluxos testáveis

### Como cliente (`cliente@email.com` / `123456`)

1. **Vitrine**: Ver serviços, clicar em detalhes, ver avaliações
2. **Popup de avaliação**: Ao abrir `index.html` logado, aparece popup pedindo para avaliar a Coloração (concluída e não avaliada)
3. **Agendamento**: Clicar em `Agendar` em qualquer serviço disponível → selecionar data → buscar horários → selecionar slot → confirmar
4. **Meus Agendamentos**: Ver histórico, cancelar agendamento futuro, avaliar serviço concluído
5. **Filtros**: Filtrar por status, data, serviço ou atendente
6. **Perfil**: Editar nome/telefone, alterar senha, excluir conta

### Como atendente (`atendente@email.com` / `123456`)

1. **Agendamentos**: Ver solicitações pendentes (incluindo "Todos os atendentes"), aprovar, recusar, marcar como concluído
2. **Agendamento manual**: Criar agendamento fantasma para cliente externo
3. **Serviços**: Criar, editar, excluir serviços
4. **Expediente**: Configurar dias e horários de trabalho
5. **Perfil**: Editar dados pessoais e senha

### Como proprietária (`proprietaria@email.com` / `123456`)

Tudo do atendente, mais:

1. **Clientes**: Ver todos os clientes, bloquear/desbloquear, excluir
2. **Funcionários**: Criar, editar, excluir contas de atendentes
3. **Agendamentos**: Filtrar por atendente/status, cancelar agendamentos de qualquer cliente

---

## Resetar dados

Para voltar ao estado inicial (dados mockados originais), execute no console do navegador:

```javascript
db_reset();
location.reload();
```

---

## Estrutura de arquivos

```
protitipo/
├── index.html              # Vitrine + catálogo
├── servico.html            # Detalhe do serviço + avaliações
├── agendamento.html        # Agendamento filter-first
├── meus-agendamentos.html  # Histórico do cliente + filtros
├── login.html              # Login
├── cadastro.html           # Cadastro de cliente
├── meu-perfil.html         # Perfil do cliente
├── gestao.html             # Área administrativa (todos os submódulos)
├── css/
│   ├── reset.css
│   └── styles.css
└── js/
    ├── mock-data.js        # Dados mockados + db helpers + slot calculator
    └── shared.js           # Auth, navegação, utilitários, modais, toasts
```
