
The user is asking a feasibility/scoping question about transactional emails. They explicitly said "não precisa implementar agora". This is a research/explanation task, but they're also evaluating an approach — I should provide a clear plan that answers their questions and outlines what would be built, so they can approve and move to implementation.

Key facts from context:
- Lovable Cloud is enabled (Supabase managed by Lovable)
- Lovable has built-in email infrastructure (Lovable Emails) — no need for Resend or external API keys
- pg_cron is available in Supabase
- Database webhooks can trigger Edge Functions
- The transactional email system in Lovable handles: queueing, retries, suppression, unsubscribe, rate limits
- All 3 triggers qualify as transactional (1:1, user-expected, event-driven)

Let me structure a concise plan addressing each of their questions.
