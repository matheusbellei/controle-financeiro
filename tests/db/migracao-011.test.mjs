import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const A = '11111111-1111-1111-1111-111111111111';
const psql = (db, sql) => execFileSync('psql', ['-h', '/var/tmp/pgtest', '-p', '5499', '-U', 'postgres', '-d', db, '-v', 'ON_ERROR_STOP=1', '-Atq'],
  { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const ler = (f) => readFileSync(f, 'utf8');
const M012 = ler('supabase/migracao-012-lembrete-e-permissoes.sql');
const M011 = ler('supabase/migracao-011-sem-metas-e-recorrentes.sql');

// Banco como está em produção: a primeira versão mais todas as atualizações até a 010.
before(() => {
  for (const db of ['finm11_mig', 'finm11_novo']) { psql('postgres', `drop database if exists ${db}`); psql('postgres', `create database ${db}`); psql(db, ler('tests/db/supabase-stub.sql')); }
  psql('finm11_novo', ler('supabase/schema.sql'));
  psql('finm11_mig', ler('tests/db/schema-antigo.sql'));
  psql('finm11_mig', `insert into auth.users values ('${A}','matheus@x.com')`);
  for (const f of readdirSync('supabase').filter((x) => /^migracao-0(0\d|10)-/.test(x)).sort()) psql('finm11_mig', ler('supabase/' + f).replace('COLOQUE-SEU-EMAIL-AQUI', 'matheus@x.com'));
  psql('finm11_mig', `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date) values ('${A}','gasto',4890,'2026-12-01','2026-12-01')`);
});

test('com meta cadastrada, a 011 para e não apaga nada', () => {
  psql('finm11_mig', `insert into goals(owner_id,name,target_cents) values ('${A}','Viagem',100)`);
  assert.throws(() => psql('finm11_mig', M011), /Nada foi apagado/);
  assert.equal(psql('finm11_mig', 'select count(*) from goals'), '1');
  psql('finm11_mig', 'delete from goals');
});

test('com as tabelas vazias, remove tudo, mantém os lançamentos e pode rodar de novo', () => {
  psql('finm11_mig', M011); psql('finm11_mig', M011);
  assert.equal(psql('finm11_mig', "select count(*) from information_schema.tables where table_name in ('recurrences','goals','goal_deposits')"), '0');
  assert.equal(psql('finm11_mig', 'select amount_cents from transactions'), '4890');
});

test('012: roda duas vezes e fecha o que sobrava', () => {
  psql('finm11_mig', M012); psql('finm11_mig', M012);
  for (const db of ['finm11_mig', 'finm11_novo'])
    assert.equal(psql(db, "select count(*) from information_schema.role_table_grants where table_schema='public' and grantee in ('anon','authenticated') and privilege_type in ('TRUNCATE','REFERENCES','TRIGGER')"), '0', db);
});

test('banco atualizado fica igual ao banco novo (schema.sql)', () => {
  const q = `select 'col',table_name,column_name,data_type,is_nullable,column_default from information_schema.columns where table_schema='public'
    union all select 'con',conrelid::regclass::text,conname,pg_get_constraintdef(oid),'','' from pg_constraint where connamespace='public'::regnamespace
    union all select 'pol',tablename,policyname,cmd,qual,with_check from pg_policies where schemaname='public'
    union all select 'idx',tablename,indexname,indexdef,'','' from pg_indexes where schemaname='public'
    union all select 'fn',proname,md5(prosrc),has_function_privilege('anon',oid,'execute')::text,has_function_privilege('authenticated',oid,'execute')::text,'' from pg_proc where pronamespace='public'::regnamespace
    union all select 'grant',table_name,grantee,privilege_type,'','' from information_schema.role_table_grants where table_schema='public' and grantee<>'postgres' order by 1,2,3,4`;
  assert.equal(psql('finm11_mig', q), psql('finm11_novo', q));
});
