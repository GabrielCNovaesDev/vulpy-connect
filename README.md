# Vulpy Connect

> Plataforma que conecta estudantes universitários a grupos de estudo, eventos acadêmicos e certificados validados para o currículo.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-BaaS-3FCF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)

---

## 🎯 Sobre o Projeto

Estudantes universitários precisam acumular horas complementares, mas encontrar eventos relevantes é fragmentado — informações espalhadas em grupos de WhatsApp, murais e e-mails. Grupos de estudo, por outro lado, têm dificuldade em divulgar seus eventos e gerenciar inscrições de forma profissional.

**Vulpy Connect** resolve esse problema centralizando a descoberta, inscrição e certificação de eventos acadêmicos em uma única plataforma. A aplicação atende dois perfis de usuário: **estudantes** que buscam eventos para sua formação, e **grupos de estudo** que organizam workshops, aulas e seminários.

O sistema cobre o ciclo completo: criação de evento com templates reutilizáveis → inscrição com controle de vagas e lista de espera → check-in presencial via QR Code → emissão automática de certificado com ID de validação único → gamificação com XP, níveis e conquistas para engajar a participação contínua.

A plataforma suporta 8 cursos universitários (Medicina, Direito, Veterinária, Engenharia, Psicologia, Administração, Enfermagem e Odontologia) com subcategorias específicas por área, permitindo filtragem precisa de eventos relevantes para cada estudante.

---

## 🖼️ Demonstração

**Acesse a aplicação em produção:** https://vulpy-connect.lovable.app/

---

## 🏗️ Arquitetura e Decisões Técnicas

```mermaid
graph TB
    subgraph Cliente
        PWA[React PWA<br/>Vite + TypeScript]
        SW[Service Worker<br/>Workbox]
    end

    subgraph Supabase
        AUTH[Auth<br/>Email/Password]
        DB[(PostgreSQL<br/>20+ tabelas)]
        RT[Realtime<br/>WebSocket]
        RPC[Edge Functions<br/>RPC]
    end

    PWA -->|Autenticação| AUTH
    PWA -->|CRUD + Queries| DB
    PWA -->|Chat + XP live| RT
    PWA -->|Lógica server-side| RPC
    SW -->|Cache NetworkFirst| DB

    style PWA fill:#61DAFB,color:#000
    style DB fill:#3FCF8E,color:#000
    style RT fill:#3FCF8E,color:#000
```

### Decisões técnicas com trade-offs

> **Decisão:** Supabase como BaaS em vez de backend custom (Spring Boot, Express)
> **Alternativas consideradas:** API REST própria com Node.js; Backend Java/Spring Boot
> **Por quê:** Velocidade de entrega — auth, banco, realtime e storage em um único serviço, sem infraestrutura para gerenciar
> **Trade-off aceito:** Vendor lock-in parcial e menor controle sobre lógica server-side complexa

> **Decisão:** PWA em vez de app nativo (React Native/Flutter)
> **Alternativas consideradas:** React Native; Flutter; App nativo iOS/Android
> **Por quê:** Alcance cross-platform imediato, instalável sem app store, compartilha 100% do código com a versão web
> **Trade-off aceito:** Acesso limitado a APIs nativas (push notifications requer Web Push API, sem acesso a NFC)

> **Decisão:** TanStack React Query em vez de Redux/Zustand para gerenciamento de estado
> **Alternativas consideradas:** Redux Toolkit; Zustand; Context API puro
> **Por quê:** O estado da aplicação é quase inteiramente server-derived — React Query oferece cache inteligente, revalidação automática e deduplicação de requests sem boilerplate
> **Trade-off aceito:** Para estado puramente client-side (theme, modals), ainda depende de Context API separado

> **Decisão:** shadcn/ui + Radix em vez de Material UI ou Chakra
> **Alternativas consideradas:** Material UI; Chakra UI; Ant Design
> **Por quê:** Componentes copiados para o projeto (não dependência externa), totalmente customizáveis, acessíveis por padrão (Radix), e nativos do Tailwind
> **Trade-off aceito:** Mais setup inicial — cada componente precisa ser adicionado individualmente

---

## 🛠️ Stack

| Camada | Tecnologia | Por que escolhi |
|--------|-----------|-----------------|
| Framework | React 18 + TypeScript | Tipagem forte reduz bugs em runtime, ecossistema maduro |
| Build | Vite 5 + SWC | HMR em <100ms, build otimizado com tree-shaking |
| UI | shadcn/ui + Radix UI | Componentes acessíveis (WAI-ARIA), controle total sobre estilo |
| Estilização | Tailwind CSS 3.4 | Utility-first elimina CSS morto, design system consistente |
| Backend | Supabase (Auth + DB + Realtime) | BaaS completo sem servidor próprio |
| State | TanStack React Query | Cache server-state com revalidação automática |
| Formulários | React Hook Form + Zod | Validação type-safe, re-renders mínimos |
| Routing | React Router DOM v6 | Nested routes, lazy loading nativo |
| PWA | vite-plugin-pwa + Workbox | Offline-first com estratégias de cache configuráveis |
| PDF | jsPDF + html2canvas | Geração de certificados no client sem servidor |
| QR Code | qrcode.react | Check-in presencial com leitura por câmera |
| Gráficos | Recharts | Dashboards responsivos para analytics de grupo |

---

## 📁 Estrutura de Pastas

```
src/
├── components/
│   ├── events/          # Componentes de evento (card, chat, comentários, ratings, QR, filtros)
│   ├── gamification/    # Barra de XP, conquistas, leaderboard, notificações de XP
│   ├── groups/          # Analytics de grupo, equipe, templates, follow
│   ├── home/            # Seções da landing page (hero, impacto, trending, depoimentos)
│   ├── layout/          # Header, Footer, MainLayout, navegação mobile
│   ├── notifications/   # Sino de notificações e itens
│   ├── onboarding/      # Seletor de curso no primeiro acesso
│   ├── profile/         # Preferências de newsletter
│   ├── pwa/             # Prompt de instalação do PWA
│   ├── social/          # Compartilhamento LinkedIn
│   ├── student/         # Exportação de currículo, cartão de referral
│   ├── theme/           # Provider e toggle de tema (dark/light)
│   └── ui/              # Componentes base shadcn/ui (50+)
├── contexts/            # AuthContext — estado global de autenticação
├── hooks/               # useUserXP, useAchievements, use-toast, use-mobile
├── integrations/        # Cliente Supabase e tipos gerados do banco
├── lib/                 # Constantes, lógica de gamificação, utilitários
└── pages/               # Páginas da aplicação (19 rotas)
```

---

## 🚀 Como Rodar Localmente

### Pré-requisitos

- Node.js 18+ 
- npm 9+ (ou bun)
- Projeto Supabase configurado (auth + banco)

### Passos

```bash
# 1. Clone o repositório
git clone https://github.com/GabrielCNovaesDev/vulpy-connect.git
cd vulpy-connect

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais Supabase

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

A aplicação estará disponível em `http://localhost:8080`.

### Outros comandos

```bash
npm run build      # Build de produção
npm run preview    # Preview do build local
npm run lint       # Lint com ESLint
```

---

## 🔐 Variáveis de Ambiente

| Variável | Descrição | Exemplo | Obrigatória? |
|----------|-----------|---------|:------------:|
| `VITE_SUPABASE_URL` | URL do projeto Supabase | `https://xxxxx.supabase.co` | ✅ |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública (anon key) | `eyJhbGciOiJIUzI1NiIs...` | ✅ |
| `VITE_SUPABASE_PROJECT_ID` | ID do projeto Supabase | `xpsihbqkkzfkvqdbaewz` | ✅ |

---

## 📡 Rotas Principais

### Públicas

| Rota | Descrição |
|------|-----------|
| `/` | Landing page com eventos em destaque e depoimentos |
| `/auth` | Login e cadastro (estudante ou grupo de estudo) |
| `/eventos` | Listagem de eventos com filtros por área e modalidade |
| `/evento/:id` | Detalhes do evento, inscrição e comentários |
| `/grupos` | Explorar grupos de estudo verificados |
| `/grupo/:groupId` | Perfil público do grupo |
| `/validar` | Validação de certificado por código único |
| `/aluno/:userId` | Portfólio público do estudante |

### Estudante (autenticado)

| Rota | Descrição |
|------|-----------|
| `/dashboard` | Dashboard com eventos inscritos e certificados |
| `/perfil` | Edição de perfil e preferências |
| `/check-in/:eventId` | Check-in presencial via QR Code |
| `/conquistas` | Conquistas e badges desbloqueados |
| `/ranking` | Leaderboard de XP entre estudantes |
| `/certificado/:id` | Visualização e download do certificado |

### Grupo de Estudo

| Rota | Descrição |
|------|-----------|
| `/grupo/dashboard` | Painel do grupo com analytics |
| `/grupo/criar-evento` | Criação de evento (com templates) |
| `/grupo/editar-evento/:eventId` | Edição de evento existente |
| `/grupo/evento/:eventId/inscritos` | Gestão de inscritos e check-ins |

---

## 🧪 Testes

O projeto ainda não possui testes automatizados. A estratégia planejada:

- **Unitários:** Vitest para lógica de negócio (`lib/gamification.ts`, hooks)
- **Componentes:** Testing Library para componentes React
- **E2E:** Playwright para fluxos críticos (cadastro → inscrição → check-in → certificado)

---

## 🗺️ Roadmap

- [x] Autenticação com dois perfis (estudante e grupo)
- [x] CRUD de eventos com templates reutilizáveis
- [x] Check-in presencial via QR Code
- [x] Emissão de certificados com validação única
- [x] Sistema de gamificação (XP, níveis, conquistas, streaks)
- [x] Chat em tempo real por evento (Supabase Realtime)
- [x] Sistema de referral entre estudantes
- [x] Newsletter semanal automática
- [x] PWA instalável com cache offline
- [x] Tema dark/light
- [x] Lista de espera com notificação
- [ ] Integração com pagamento (Stripe/PIX) para eventos pagos

---

## 📚 Aprendizados

- Aprendi a usar Supabase Realtime para manter o chat de eventos e as notificações de XP sincronizados entre múltiplos clientes sem polling — a subscription por canal com filtro `user_id=eq.${id}` evita receber dados de outros usuários.

- Projetei o sistema de gamificação com a fórmula `floor(sqrt(xp/100)) + 1` para calcular nível. A curva quadrática garante que os primeiros níveis são rápidos (engajamento inicial) enquanto os últimos exigem dedicação real — testei várias curvas antes de chegar nessa.

- Implementei PWA com estratégia `NetworkFirst` para chamadas ao Supabase (dados sempre frescos quando online) e fallback para cache de 5 minutos quando offline. Isso permite que estudantes consultem seus certificados mesmo sem conexão.

- Construí o fluxo de certificados com ID de validação único no formato `VULPY-XXXXXXXX`, permitindo que qualquer pessoa valide a autenticidade sem precisar de login — decisão importante para que coordenadores de curso aceitem os certificados.

- Separar a lógica de XP em `lib/gamification.ts` com funções puras (`calculateLevel`, `getLevelProgress`, `xpForLevel`) facilitou testar a progressão sem depender do banco — e permite reutilizar a mesma lógica no frontend e em futuras Edge Functions.

---

## 📄 Licença

**Todos os direitos reservados.** Este software é proprietário. Não é permitido copiar, modificar, distribuir ou utilizar o código sem autorização expressa do autor.

© 2025 Gabriel C. Novaes / CNTECH

---

## 👤 Autor

**Gabriel C. Novaes**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Gabriel_Novaes-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/gabrielhcnovaes/)
[![GitHub](https://img.shields.io/badge/GitHub-GabrielCNovaesDev-181717?logo=github&logoColor=white)](https://github.com/GabrielCNovaesDev)
