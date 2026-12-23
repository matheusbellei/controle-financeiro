-- Protege o lembrete diário e tira permissões que sobravam. Não altera nenhum lançamento. Pode rodar mais de uma vez.
begin;

-- Um fuso ou endereço inválido numa conta parava o lembrete de todas.
alter table public.lembrete_config drop constraint if exists lembrete_config_fuso_check;
alter table public.lembrete_config add constraint lembrete_config_fuso_check check (fuso = 'America/Sao_Paulo');

-- Só os serviços de notificação dos navegadores: Chrome/Android, iPhone/Safari, Firefox e Edge.
alter table public.push_inscricoes drop constraint if exists push_inscricoes_endpoint_check;
alter table public.push_inscricoes add constraint push_inscricoes_endpoint_check
  check (length(endpoint) <= 1000 and endpoint ~ '^https://(([a-z0-9-]+\.)*(google|googleapis)\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/');

-- O Supabase dá estas três por padrão; o app não usa, e TRUNCATE ignora as regras de privacidade.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;

commit;
