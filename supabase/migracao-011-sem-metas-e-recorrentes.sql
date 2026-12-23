-- Metas e Recorrentes saíram do app: apaga as tabelas delas e o que ligava lançamentos a recorrentes.
-- Também trava a cor da tag no formato #RRGGBB e fecha duas funções internas que qualquer visitante podia chamar.
-- Rode DEPOIS de publicar a versão nova do app (a antiga ainda procura essas tabelas).
-- Se houver alguma meta ou recorrente cadastrado, para e não muda nada. Pode rodar mais de uma vez.
begin;

do $$
declare
  t text;
  n bigint;
begin
  foreach t in array array['recurrences', 'goals', 'goal_deposits'] loop
    if to_regclass('public.' || t) is not null then
      execute format('select count(*) from public.%I', t) into n;
      if n > 0 then raise exception 'A tabela % tem % registro(s). Nada foi apagado.', t, n; end if;
    end if;
  end loop;
end $$;

drop policy if exists "criar o meu" on public.transactions;
drop policy if exists "editar o meu" on public.transactions;
create policy "criar o meu" on public.transactions for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "editar o meu" on public.transactions for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

alter table public.transactions drop column if exists recurrence_id, drop column if exists competence_month;
drop table if exists public.goal_deposits;
drop table if exists public.goals;
drop table if exists public.recurrences;

alter table public.tags drop constraint if exists tags_color_check;
alter table public.tags add constraint tags_color_check check (color ~* '^#[0-9a-f]{6}$');

revoke execute on function public.handle_new_user() from public, anon, authenticated;
do $$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

commit;
