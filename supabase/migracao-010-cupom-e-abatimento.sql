-- Reembolsos: cupom de desconto (fecha a pendência sem dinheiro) e abatimento combinado numa dívida futura.
-- Pode rodar mais de uma vez.
alter table public.transactions
  add column if not exists reembolso_cupom_cents bigint check (reembolso_cupom_cents >= 0),
  add column if not exists reembolso_cupom_data date,
  add column if not exists reembolso_combinado_cents bigint check (reembolso_combinado_cents >= 0);
