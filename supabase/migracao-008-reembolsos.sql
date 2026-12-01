-- Atualização 008 — reembolsos e devoluções ligados à compra.
-- Rode uma vez no SQL Editor do Supabase (pode rodar de novo sem problema).
-- Não altera nenhum lançamento: os atuais continuam iguais.
--   minha_parte_cents: quanto da compra é seu (vazio = o valor inteiro).
--   reembolso_de: na devolução, aponta para a compra que ela devolve. Apagar a compra apaga as devoluções.

alter table public.transactions
  add column if not exists minha_parte_cents bigint check (minha_parte_cents >= 0),
  add column if not exists reembolso_de uuid references public.transactions(id) on delete cascade;

create index if not exists transactions_reembolso_idx on public.transactions (reembolso_de);
