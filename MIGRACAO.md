# Migração Lovable → Supabase próprio + Resend + Vercel

| | |
|---|---|
| Supabase | projeto **vulpy-connect**, ref `ptajwgbchgpjrwsmpcwh`, org CNTech, São Paulo |
| URL da API | `https://ptajwgbchgpjrwsmpcwh.supabase.co` |
| Domínio | `vulpyacademy.com` (registrado na Hostinger, **DNS na Cloudflare**) |
| E-mail | Resend, domínio `vulpyacademy.com` verificado |
| Hospedagem | Vercel |

## Já feito

- Banco criado e completo: 28 tabelas, 23 funções, 13 triggers, 77 policies, 66 conquistas de aluno,
  8 de grupo, 3 jobs agendados, chat e notificações em tempo real.
  Base única: `supabase/migrations/20261206000000_full_schema_dump.sql`.
  As migrations antigas estão em `supabase/migrations_lovable_legacy/` só como histórico — não rode.
- 9 edge functions publicadas.
- Código sem dependências do Lovable; e-mail via Resend; `.env` fora do git.
- Domínio verificado no Resend.

---

## Passo a passo do que falta

Faça na ordem. Cada passo diz como saber que deu certo.

### Passo 1 — Chave de API e webhook no Resend

1. Entre em https://resend.com → **API Keys** → **Create API Key**.
   - Name: `vulpy-supabase`
   - Permission: **Sending access**
   - Domain: `vulpyacademy.com`
2. Copie a chave (começa com `re_`). Ela só aparece uma vez — cole direto no Passo 2, não no chat.
3. Vá em **Webhooks** → **Add Endpoint**.
   - Endpoint URL: `https://ptajwgbchgpjrwsmpcwh.supabase.co/functions/v1/handle-email-events`
   - Events: marque só `email.bounced` e `email.complained`
4. Abra o webhook criado e copie o **Signing Secret** (começa com `whsec_`).

✅ Deu certo se: a API Key aparece na lista e o webhook aparece como ativo.

### Passo 2 — Secrets das Edge Functions no Supabase

1. Abra https://supabase.com/dashboard/project/ptajwgbchgpjrwsmpcwh/functions/secrets
   (ou: projeto → **Edge Functions** → **Secrets**).
2. Adicione um por um (**Add new secret**):

   | Name | Value |
   |---|---|
   | `RESEND_API_KEY` | a chave `re_...` do Passo 1 |
   | `RESEND_WEBHOOK_SECRET` | o `whsec_...` do Passo 1 |
   | `SITE_URL` | `https://vulpyacademy.com` |
   | `MERCADOPAGO_ACCESS_TOKEN` | ver Passo 3 |
   | `EMAIL_FROM` (opcional) | `Vulpy <noreply@vulpyacademy.com>` |

3. Clique em **Save**. As funções passam a usar os valores na hora, sem novo deploy.

✅ Deu certo se: no Resend → Webhooks → seu endpoint → **Send test event**, a resposta é `200`
(antes do secret, a função devolve `500`).

### Passo 3 — Token do Mercado Pago

1. Entre em https://www.mercadopago.com.br/developers/panel/app e abra a aplicação do Vulpy
   (a mesma cuja Public Key está em `VITE_MERCADOPAGO_PUBLIC_KEY`).
2. **Credenciais de produção** → copie o **Access Token** (começa com `APP_USR-`).
3. Cole como `MERCADOPAGO_ACCESS_TOKEN` no Passo 2.
4. Não precisa configurar webhook no painel do Mercado Pago: o app já envia a URL de notificação
   (`.../functions/v1/mercadopago-webhook`) em cada pagamento.

> Para testar sem dinheiro real, use antes as **Credenciais de teste** (Public Key e Access Token de teste)
> e troque pelas de produção quando o teste passar.

✅ Deu certo se: no Passo 9, ao clicar em pagar um evento, abre o checkout do Mercado Pago.

### Passo 4 — Auth do Supabase (URLs e SMTP)

**URLs**
1. Abra https://supabase.com/dashboard/project/ptajwgbchgpjrwsmpcwh/auth/url-configuration
2. **Site URL**: `https://vulpyacademy.com`
3. **Redirect URLs** → **Add URL**, uma por vez:
   - `https://vulpyacademy.com/**`
   - `https://www.vulpyacademy.com/**`
   - `https://*-gabrielcnovaesdevs-projects.vercel.app/**` (ajuste para o nome do seu time na Vercel, Passo 6)
   - `http://localhost:8080/**`

**SMTP** (sem isso o Supabase manda poucos e-mails de confirmação por hora)
1. Abra **Authentication** → **Emails** → **SMTP Settings** → ative **Enable Custom SMTP**.
2. Preencha:
   - Sender email: `noreply@vulpyacademy.com`
   - Sender name: `Vulpy`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: uma API Key do Resend (pode criar outra só para isso, ex.: `vulpy-auth-smtp`)
3. **Save**.
4. Opcional: em **Emails** → **Templates**, traduza os textos de "Confirm signup" e "Reset password"
   para português.

✅ Deu certo se: no Passo 9, o e-mail de confirmação de cadastro chega em menos de 1 minuto,
vindo de `noreply@vulpyacademy.com`.

### Passo 5 — Juntar a migração na `main`

1. Abra o Pull Request da branch `migracao-supabase-vercel` no GitHub e clique em **Merge**.
2. **Atenção ao Lovable:** o Lovable sincroniza com a `main`. Depois do merge, **não edite mais pelo Lovable**:
   ele não conhece o banco novo e pode desfazer mudanças (já recolocou os plugins dele uma vez).
   Se quiser garantir, no Lovable → **Settings** → **GitHub** → desconecte o repositório.

✅ Deu certo se: a `main` no GitHub tem o arquivo `MIGRACAO.md`.

### Passo 6 — Projeto na Vercel

1. https://vercel.com/new → **Import Git Repository** → `GabrielCNovaesDev/vulpy-connect`.
2. Framework: **Vite** (detecta sozinho pelo `vercel.json`). Não mude build/output.
3. **Environment Variables** — adicione as 4 (copie do seu `.env` local):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_SUPABASE_PROJECT_ID`
   - `VITE_MERCADOPAGO_PUBLIC_KEY`
4. **Deploy**. Leva 1–2 minutos.
5. Abra a URL `...vercel.app` que a Vercel mostrar e confira se a home carrega e lista os grupos/eventos
   (vazio é normal — o banco é novo).
6. Ajuste no Passo 4 a Redirect URL `*.vercel.app` com o nome real do projeto/time.

✅ Deu certo se: a página abre, `/eventos` carrega sem erro, e recarregar a página numa rota interna
(ex.: `/eventos`) não dá 404.

### Passo 7 — Domínio na Vercel + DNS na Cloudflare

1. Vercel → projeto → **Settings** → **Domains** → adicione `vulpyacademy.com` e depois `www.vulpyacademy.com`
   (escolha redirecionar `www` para o domínio sem `www`).
2. A Vercel mostra os registros a criar. Normalmente:
   - `A` · Name `@` · Value `76.76.21.21`
   - `CNAME` · Name `www` · Value `cname.vercel-dns.com`
3. Cloudflare → `vulpyacademy.com` → **DNS** → **Records**:
   - **Apague** os registros `A`/`CNAME` antigos de `@` e `www` que apontam para o Lovable
     (o do Lovable costuma ser `A @ 185.158.133.1`). Não mexa nos registros do Resend
     (`send`, `rsend`, `resend._domainkey`) nem nos MX sem nome.
   - Crie os registros da Vercel com **Proxy status: DNS only** (nuvem cinza).
4. Volte na Vercel e espere os dois domínios ficarem com ✅ **Valid Configuration** (minutos, às vezes até 1 h).
   O certificado HTTPS é emitido sozinho.

✅ Deu certo se: `https://vulpyacademy.com` abre o site novo com cadeado.

### Passo 8 — Desligar o Lovable

Só depois do Passo 9 passar:
1. Lovable → projeto → **Settings** → **Domains** → remova `vulpyacademy.com`.
2. Lovable → desconecte o GitHub (se não fez no Passo 5).
3. Na Cloudflare, apague registros com nome `notify` (e-mail antigo do Lovable), se existirem.

### Passo 9 — Teste completo em produção

Use dois e-mails reais seus (ex.: `voce+aluno@gmail.com` e `voce+grupo@gmail.com`).

| # | Ação | Esperado |
|---|---|---|
| 1 | Cadastrar **aluno** | E-mail de confirmação chega; ao confirmar, entra logado |
| 2 | Cadastrar **grupo de estudo** | Perfil de grupo criado com nome e área |
| 3 | Grupo cria evento **gratuito** e publica | Evento aparece em `/eventos` |
| 4 | Aluno segue o grupo antes do passo 3 | Notificação "Novo evento de ..." |
| 5 | Aluno se inscreve no evento gratuito | Notificação + e-mail "Inscrição confirmada" |
| 6 | Grupo cria evento **pago** (R$ 1) | Aluno clica em pagar → abre o Mercado Pago |
| 7 | Pagar (cartão de teste, se credenciais de teste) | Volta ao site; inscrição aparece como paga |
| 8 | Check-in por QR Code | Presença registrada; XP/sequência atualizam |
| 9 | Grupo conclui o evento e emite certificados | E-mail "Certificado pronto"; `/validar` encontra o código |
| 10 | Chat ao vivo do evento | Mensagens aparecem sem recarregar |
| 11 | Trocar foto do perfil | Avatar sobe e aparece |

Se algo falhar: Supabase → **Edge Functions** → função → **Logs**, e Resend → **Emails** para ver entregas.

### Passo 10 — Falhas de segurança herdadas do Lovable ✅ corrigidas

Migration `supabase/migrations/20261206120000_security_fixes.sql` (já aplicada no banco):
- Inscrição em evento pago só é marcada como paga pelo webhook do Mercado Pago; pelo navegador,
  só dá para se inscrever (a si mesmo) em evento gratuito e aberto.
- `add_user_xp` não pode mais ser chamada pelo navegador. O XP de indicação (200) agora é dado
  pelo banco no cadastro, a partir do código de indicação enviado junto com o signup — e passa a
  funcionar também com confirmação de e-mail ligada.
- Check-in: só a própria pessoa, inscrita, a partir de 2 h antes do evento, com o evento publicado/em andamento.
- Gravação direta em `event_registrations` e `referrals` pelo navegador foi fechada.
- Testado no banco: 8 tentativas de ataque bloqueadas e 7 fluxos legítimos funcionando.

Limite conhecido: o QR Code de check-in é só o link do evento. Quem tiver o link consegue fazer
check-in a partir de 2 h antes, mesmo sem estar no local. Para eventos presenciais, o ideal no futuro
é um código que o grupo mostra na hora ou o grupo escanear o QR do aluno.

### Passo 11 — Testes automatizados

A sessão de testes E2E (Playwright) já está criada e esperando este merge. Depois do Passo 5,
peça para ela continuar.

---

## Comandos úteis

Publicar as edge functions de novo (depois de `npx supabase login`, uma vez por máquina):
```powershell
npx supabase functions deploy --remote=ptajwgbchgpjrwsmpcwh --use-api
```

Rodar local:
```powershell
npm install
npm run dev
```
