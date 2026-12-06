# Migração Lovable → Supabase próprio + Vercel

Projeto Supabase: **vulpy-connect** (`ptajwgbchgpjrwsmpcwh`, org CNTech, sa-east-1)
Domínio: `vulpyacademy.com` (registrado na Hostinger, **DNS gerenciado na Cloudflare**)

## O que já mudou no código

- Banco/auth/storage apontam para o projeto novo (`.env`, `supabase/config.toml`).
- `.env` saiu do git (estava commitado) e entrou no `.gitignore`.
- E-mail: o serviço do Lovable (`@lovable.dev/email-js`) foi trocado pelo **Resend**
  (`supabase/functions/_shared/transactional-email-templates/send-email.ts`).
  Endereços com bounce/reclamação ficam em `suppressed_emails` e deixam de receber.
- `handle-email-events` agora recebe o webhook do Resend.
- `preview-transactional-email` foi removida (só existia para o editor do Lovable).
- Links dos e-mails usam `SITE_URL` (padrão `https://vulpyacademy.com`).
- Removidos: `lovable-tagger`, plugins `@lovable.dev/*`, `previewAuthStorage.ts`, lockfiles do bun (usa npm).
- Banco: `supabase/migrations/20261206000000_full_schema_dump.sql` é a base única (dump do banco do Lovable,
  sem as 6 funções da fila de e-mail do Lovable, que dependiam de `pgmq`). As migrations antigas ficaram em
  `supabase/migrations_lovable_legacy/` só como histórico — não rode.
- Jobs agendados (pg_cron) chamam as funções com a anon key pública do projeto novo.
- `vercel.json` com rewrite de SPA (rotas do React Router funcionam ao recarregar).

## Passos que dependem de você

### 1. Resend ✅ domínio verificado (DNS configurado pela Cloudflare)
1. ~~Adicionar e verificar `vulpyacademy.com`~~ — feito.
2. Se existirem registros `notify` (NS/CNAME) do e-mail do Lovable na Cloudflare, apague depois do go-live.
3. Crie uma **API Key** (permissão *Sending access*).
4. Em **Webhooks**, crie um endpoint
   `https://ptajwgbchgpjrwsmpcwh.supabase.co/functions/v1/handle-email-events`
   com os eventos `email.bounced` e `email.complained`. Copie o *signing secret*.

### 2. Publicar as Edge Functions (CLI)
Uma vez por máquina, faça login (abre o navegador):
```powershell
npx supabase login
```
Depois, para publicar todas as funções (também a cada mudança nelas):
```powershell
npx supabase functions deploy --project-ref ptajwgbchgpjrwsmpcwh --use-api
```

### 2b. Secrets das Edge Functions
Supabase → Project Settings → Edge Functions → Secrets:

| Nome | Valor |
|---|---|
| `RESEND_API_KEY` | chave do Resend |
| `RESEND_WEBHOOK_SECRET` | signing secret do webhook (`whsec_...`) |
| `MERCADOPAGO_ACCESS_TOKEN` | access token de produção do Mercado Pago |
| `SITE_URL` | `https://vulpyacademy.com` |
| `EMAIL_FROM` (opcional) | ex.: `Vulpy <noreply@vulpyacademy.com>` |

### 3. Auth do Supabase
- Authentication → URL Configuration: **Site URL** `https://vulpyacademy.com`;
  Redirect URLs: `https://vulpyacademy.com/**`, `https://*.vercel.app/**`, `http://localhost:8080/**`.
- Authentication → Emails → **SMTP Settings**: ative SMTP customizado com o Resend
  (host `smtp.resend.com`, porta 465, usuário `resend`, senha = API key do Resend,
  remetente `noreply@vulpyacademy.com`). Sem isso o Supabase só envia poucos e-mails
  de confirmação por hora.

### 4. Mercado Pago
No painel de desenvolvedor, atualize a URL de notificação (webhook) para
`https://ptajwgbchgpjrwsmpcwh.supabase.co/functions/v1/mercadopago-webhook`.

### 5. Vercel
1. Importe o repo `GabrielCNovaesDev/vulpy-connect` em https://vercel.com/new.
2. Em Environment Variables, cadastre as 4 variáveis `VITE_*` do `.env`.
3. Deploy.
4. Settings → Domains: adicione `vulpyacademy.com` e `www.vulpyacademy.com`.
   Na **Cloudflare** (DNS), crie os registros que a Vercel mostrar (normalmente
   `A @ 76.76.21.21` e `CNAME www cname.vercel-dns.com`) com o proxy **desligado**
   (nuvem cinza, "DNS only"), e apague os registros antigos que apontavam para o Lovable.

### 6. Falhas de segurança herdadas do Lovable (corrigir antes de divulgar)
- `register_for_event` aceita `p_payment_status` do navegador: dá para se inscrever em evento pago como `paid` sem pagar.
- `add_user_xp` pode ser chamada por qualquer um para dar XP a qualquer usuário.
- `perform_checkin` permite check-in em si mesmo sem estar no evento.

### 7. Desligar o Lovable
Só depois que o site novo estiver no ar e testado: desconecte o domínio no Lovable.
