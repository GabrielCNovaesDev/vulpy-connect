# Plano — Ajustes do cliente (reunião)

Analisei a lista da imagem comparando com o que já existe no projeto. Segue o status de cada item e o que precisa ser feito.

## Status item a item

| # | Pedido do cliente | Status atual |
|---|---|---|
| 1 | Títulos para quem mais assistiu no dia / semana / mês / ano | **Não existe** — temos 66 conquistas, mas nenhuma sazonal/leaderboard |
| 2 | Seguir grupo + notificação quando grupo postar + cupom de desconto | **Parcial** — botão "Seguir" e tabela `group_followers` existem, mas não há notificação automática nem cupom |
| 3 | Criador adiciona "Membros" da equipe | **Parcial** — `TeamTab` já adiciona usuários, mas só com papel `admin` (acesso total) |
| 4 | Membros com permissões limitadas (não alteram cadastro do grupo) | **Não existe** — papel "membro de equipe" restrito ainda não existe |
| 5 | Membros automaticamente inscritos nos eventos (sem pagar) | **Não existe** |
| 5b | Liberdades durante evento online (destaque "membro", silenciar, bloquear tela) | **Adiado** — depende de transmissão ao vivo nativa (plano futuro). Vamos preparar só o destaque visual de "membro da equipe" |
| 6 | Conquistas para o grupo (por realizar eventos, não por assistir) | **Não existe** — conquistas atuais são só para alunos |
| 7 | Aba do grupo: criar evento fechado (reunião só do grupo) | **Não existe** |
| 8 | Implementar eventos internos | Mesma coisa do #7 — agrupado |

---

## O que será implementado

### 1. Títulos sazonais "Top Espectador" (#1)
Sistema separado das conquistas permanentes — são títulos provisórios que mudam de dono.

- Nova tabela `seasonal_titles` com `(user_id, title_key, period_start, period_end)` para `top_day`, `top_week`, `top_month`, `top_year`.
- Cron diário (edge function) que apura, com base em `event_registrations` + check-ins, quem mais participou de eventos em cada janela e atribui o título.
- Badge especial no perfil do aluno (`StudentDashboard`, `Profile`, `Ranking`) com gradiente dourado distinto das conquistas comuns.

### 2. Notificação + cupom para seguidores (#2)
- Trigger no insert de `events` com `status='published'` → cria `notifications` para todos em `group_followers` daquele grupo (tipo `new_group_event`).
- Nova tabela `event_follower_discounts` opcional por evento: criador define `discount_percent` (ex.: 10%) válido só para quem já seguia o grupo antes da publicação.
- Aplicação do desconto no fluxo de inscrição paga.

### 3 + 4. Papel "Membro" com permissões limitadas (#3, #4)
- Atualizar o CHECK de `group_members.role` para incluir `'member'` (além de `owner`/`admin`).
- Atualizar `is_group_member` para considerar os três papéis, mas criar função nova `can_edit_group(group_id, uid)` que só aceita `owner`/`admin` — usada nas policies de `study_groups` (edição de cadastro), `event_templates`, etc.
- Eventos continuam podendo ser criados/editados por `admin`/`owner`. `Member` **não edita** cadastro do grupo nem promove outros.
- `TeamTab` ganha seletor de papel ao convidar (Admin / Membro) e badge visual diferente.

### 5. Inscrição automática de membros em eventos (#5)
- Trigger ao publicar evento → insere automaticamente todos os `group_members` em `event_registrations` com flag `auto_enrolled=true` e `paid=true` (preço efetivo zero).
- Trigger ao adicionar novo membro → inscreve em todos os eventos futuros do grupo.
- Badge "Equipe" no card do inscrito (lista de participantes, chat do evento) — preparação visual para o destaque solicitado.

### 6. Conquistas para o Grupo de Estudo (#6)
- Nova tabela `group_achievements` (catálogo) + `study_group_achievements` (desbloqueadas).
- Critérios baseados em **realizar** eventos: ex. "Primeiro Evento", "10 Eventos Realizados", "100 Participantes", "Evento com nota média ≥ 4.8", "1.000 Certificados Emitidos".
- Trigger ao mudar `events.status` para `completed` reavalia conquistas do grupo.
- Aba "Conquistas" dentro do `GroupDashboard` e exibição pública na `GroupProfile`.

### 7 + 8. Eventos fechados / internos (#7, #8)
- Adicionar coluna `visibility` em `events` (`public` | `internal`), default `public`.
- Eventos `internal` aparecem só para `group_members`, ficam fora do `/eventos` público, **não** geram certificado público (ou geram, mas marcado como "interno" — decisão a confirmar) e **não** disparam notificação para seguidores.
- Nova aba "Reuniões / Eventos Internos" dentro do `GroupDashboard` para criar e listar esses eventos.
- Auto-inscrição do item #5 vale também aqui (cumpre o "membros automaticamente inscritos").

---

## Detalhes técnicos

**Migração SQL única** cobrindo:
- Coluna `events.visibility` + enum.
- `group_members.role` agora aceita `'member'`; função `can_edit_group` + atualização de policies.
- Tabelas `seasonal_titles`, `group_achievements`, `study_group_achievements`, `event_follower_discounts`.
- Triggers: publish-event → notifica seguidores + auto-enrolla membros; member-added → auto-enrolla em eventos futuros; event-completed → reavalia conquistas do grupo.
- Seed inicial das conquistas de grupo e dos quatro `title_key`s sazonais.

**Edge functions:**
- `assign-seasonal-titles` (cron diário) — apura janelas e grava `seasonal_titles`.
- Extensão da `send-event-reminders` para também enviar email aos seguidores na publicação (opcional, podemos só notificar in-app no v1).

**Frontend:**
- `CreateEvent`: toggle "Evento interno" + campo opcional "Desconto para seguidores".
- `TeamTab`: seletor Admin/Membro, badge diferenciada.
- `GroupDashboard`: nova aba "Eventos Internos" e nova aba "Conquistas do Grupo".
- `GroupProfile`: vitrine de conquistas do grupo.
- `StudentDashboard`/`Profile`/`Ranking`: faixa dourada com título sazonal ativo.
- `EventCard` / lista de inscritos: badge "Equipe" quando `auto_enrolled=true`.

## O que **não** vai entrar agora (alinhamento)

- Silenciar e bloquear tela de participantes durante transmissão ao vivo — depende da feature futura de live nativa. Deixaremos o destaque visual de "membro da equipe" pronto para quando a transmissão existir.
- Trilhas, roadmaps e armazenamento de vídeo — fora do escopo desta rodada, mas a estrutura de "eventos internos" e "papel membro" já abre caminho para essas features.

## Perguntas para confirmar antes de codar

1. Eventos **internos** devem gerar certificado válido ou ficar fora do portfólio público do aluno?
2. O desconto para seguidores é **percentual fixo por evento** (ex.: 10%) ou cupom configurável (valor / validade)?
3. Para o título "Top Espectador do Dia", a janela conta **inscrições confirmadas** ou apenas **check-ins realizados**?

Posso seguir e implementar tudo de uma vez, ou prefere fatiar em entregas (ex.: primeiro membros+eventos internos, depois títulos+conquistas de grupo, depois cupom)?