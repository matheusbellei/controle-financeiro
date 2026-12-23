import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PG = { host: process.env.PGTEST_HOST || '/var/tmp/pgtest', port: process.env.PGTEST_PORT || '5499' };
const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

function psql(db, sql) {
  return execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', db,
    '-v', 'ON_ERROR_STOP=1', '-Atq', '-c', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function psqlFile(db, file) {
  execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', db,
    '-v', 'ON_ERROR_STOP=1', '-q', '-f', file], { stdio: ['ignore', 'pipe', 'pipe'] });
}
// Executa SQL como um usuário logado (ou anon quando uid é null).
function as(uid, sql) {
  const role = uid ? 'authenticated' : 'anon';
  const claim = uid ? `set local request.jwt.claim.sub = '${uid}';` : '';
  return psql('finteste', `begin; set local role ${role}; ${claim} ${sql}; commit;`);
}
function fails(fn, re) { assert.throws(fn, (e) => re.test(String(e.stderr || e.message))); }

before(() => {
  psql('postgres', 'drop database if exists finteste');
  psql('postgres', 'drop database if exists finteste_mig');
  psql('postgres', 'drop database if exists finteste_mig3');
  psql('postgres', 'drop database if exists finteste_mig4');
  psql('postgres', 'create database finteste');
  psqlFile('finteste', 'tests/db/supabase-stub.sql');
  psqlFile('finteste', 'supabase/schema.sql');
  psql('finteste', `insert into auth.users values ('${A}','matheus@x.com'),('${B}','ela@x.com')`);
});

test('as 7 tabelas existem com RLS ligado', () => {
  const out = psql('finteste', "select tablename||':'||rowsecurity from pg_tables where schemaname='public' order by 1");
  assert.equal(out, ['budgets:true', 'frases:true', 'lembrete_config:true', 'profiles:true',
    'push_inscricoes:true', 'tags:true', 'transactions:true'].join('\n'));
});

test('novo usuário em auth.users ganha perfil com o e-mail como nome', () => {
  assert.equal(psql('finteste', `select name from profiles where id='${A}'`), 'matheus@x.com');
});

test('usuário grava lançamento próprio e não consegue gravar em nome do outro', () => {
  as(A, `insert into transactions(owner_id,kind,amount_cents,description,purchase_date,competence_date,payment)
         values ('${A}','gasto',4890,'Padaria','2026-11-02','2026-11-02','pix')`);
  fails(() => as(A, `insert into transactions(owner_id,kind,amount_cents,description,purchase_date,competence_date,payment)
         values ('${B}','gasto',100,'x','2026-11-02','2026-11-02','pix')`), /row-level security/);
});

test('a outra pessoa não vê, não altera e não exclui o lançamento', () => {
  assert.equal(as(B, `select description from transactions where owner_id='${A}'`), '');
  as(B, `update transactions set amount_cents=1 where owner_id='${A}'`);
  as(B, `delete from transactions where owner_id='${A}'`);
  assert.equal(psql('finteste', `select amount_cents from transactions where owner_id='${A}'`), '4890');
});

test('visitante sem login não lê nada', () => {
  fails(() => as(null, 'select * from tags'), /permission denied/);
  fails(() => as(null, 'select * from transactions'), /permission denied/);
});

test('tags: cada um cria, edita e exclui só as próprias', () => {
  as(A, `insert into tags(name,color,icon,created_by) values ('Moradia','#6F4E37','home','${A}')`);
  as(B, `update tags set name='Casa' where name='Moradia'`);
  as(A, `insert into tags(name,color,icon,created_by) values ('Temporária','#6F4E37','tag','${A}')`);
  as(B, `delete from tags where name='Temporária'`);
  assert.equal(psql('finteste', `select string_agg(name, ',' order by name) from tags`), 'Moradia,Temporária');
  as(A, `delete from tags where name='Temporária'`);
  fails(() => as(B, `insert into tags(name,owner_id) values ('Invasora','${A}')`), /row-level security/);
  assert.equal(psql('finteste', `select name from tags`), 'Moradia');
});

test('tipo e pagamento só aceitam os valores combinados', () => {
  fails(() => as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date)
         values ('${A}','saque',1,'2026-11-02','2026-11-02')`), /check constraint/);
  fails(() => as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date,payment)
         values ('${A}','gasto',1,'2026-11-02','2026-11-02','boleto')`), /check constraint/);
});

test('orçamento é um por pessoa e por tag', () => {
  const t = psql('finteste', `select id from tags limit 1`);
  as(A, `insert into budgets(owner_id,tag_id,monthly_cents) values ('${A}','${t}',100000)`);
  fails(() => as(A, `insert into budgets(owner_id,tag_id,monthly_cents) values ('${A}','${t}',5)`), /duplicate key/);
  as(B, `insert into budgets(owner_id,tag_id,monthly_cents) values ('${B}','${t}',50000)`);
});

test('doação é aceita como tipo de lançamento', () => {
  as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date,payment)
         values ('${A}','doacao',5000,'2026-11-03','2026-11-03','pix')`);
});

test('atualização 002 em um banco antigo passa a aceitar doação', () => {
  psql('postgres', 'drop database if exists finteste_mig');
  psql('postgres', 'create database finteste_mig');
  const old = readFileSync('tests/db/schema-antigo.sql', 'utf8').replaceAll(",'doacao'", '');
  execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', 'finteste_mig', '-v', 'ON_ERROR_STOP=1', '-q'],
    { input: readFileSync('tests/db/supabase-stub.sql', 'utf8') + old, stdio: ['pipe', 'pipe', 'pipe'] });
  psql('finteste_mig', `insert into auth.users values ('${A}','m@x.com')`);
  const ins = `insert into public.transactions(owner_id,kind,amount_cents,purchase_date,competence_date) values ('${A}','doacao',1,'2026-11-03','2026-11-03')`;
  assert.throws(() => psql('finteste_mig', ins));
  psqlFile('finteste_mig', 'supabase/migracao-002-doacoes.sql');
  psqlFile('finteste_mig', 'supabase/migracao-002-doacoes.sql'); // rodar duas vezes não quebra
  psql('finteste_mig', ins);
});

test('lançamento pode ser marcado como extraordinário (padrão: não)', () => {
  const id = as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date,payment)
         values ('${A}','gasto',100,'2026-11-03','2026-11-03','pix') returning id`);
  assert.equal(psql('finteste', `select extraordinario from transactions where id='${id}'`), 'f');
  as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date,payment,extraordinario)
         values ('${A}','gasto',1500000,'2026-11-03','2026-11-03','pix',true)`);
});

test('atualização 003 adiciona extraordinário a um banco já em uso', () => {
  psql('postgres', 'drop database if exists finteste_mig3');
  psql('postgres', 'create database finteste_mig3');
  const old = readFileSync('tests/db/schema-antigo.sql', 'utf8');
  execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', 'finteste_mig3', '-v', 'ON_ERROR_STOP=1', '-q'],
    { input: readFileSync('tests/db/supabase-stub.sql', 'utf8') + old, stdio: ['pipe', 'pipe', 'pipe'] });
  psql('finteste_mig3', `insert into auth.users values ('${A}','m@x.com')`);
  psql('finteste_mig3', `insert into public.transactions(owner_id,kind,amount_cents,purchase_date,competence_date) values ('${A}','gasto',1,'2026-11-03','2026-11-03')`);
  psqlFile('finteste_mig3', 'supabase/migracao-003-extraordinario-excluir-tags.sql');
  psqlFile('finteste_mig3', 'supabase/migracao-003-extraordinario-excluir-tags.sql');
  assert.equal(psql('finteste_mig3', 'select extraordinario from public.transactions'), 'f');
});

test('atualização 004 guarda quanto do lançamento é extraordinário', () => {
  psql('postgres', 'drop database if exists finteste_mig4');
  psql('postgres', 'create database finteste_mig4');
  const old = readFileSync('tests/db/schema-antigo.sql', 'utf8');
  execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', 'finteste_mig4', '-v', 'ON_ERROR_STOP=1', '-q'],
    { input: readFileSync('tests/db/supabase-stub.sql', 'utf8') + old, stdio: ['pipe', 'pipe', 'pipe'] });
  psqlFile('finteste_mig4', 'supabase/migracao-003-extraordinario-excluir-tags.sql');
  psqlFile('finteste_mig4', 'supabase/migracao-004-extraordinario-parcial.sql');
  psqlFile('finteste_mig4', 'supabase/migracao-004-extraordinario-parcial.sql');
  psql('finteste_mig4', `insert into auth.users values ('${A}','m@x.com')`);
  psql('finteste_mig4', `insert into public.transactions(owner_id,kind,amount_cents,purchase_date,competence_date,extraordinario,extraordinario_cents) values ('${A}','gasto',1550000,'2026-11-03','2026-11-03',true,1500000)`);
  assert.throws(() => psql('finteste_mig4', `insert into public.transactions(owner_id,kind,amount_cents,purchase_date,competence_date,extraordinario_cents) values ('${A}','gasto',1,'2026-11-03','2026-11-03',-5)`));
});

test('schema novo já tem a coluna de valor extraordinário', () => {
  as(A, `insert into transactions(owner_id,kind,amount_cents,purchase_date,competence_date,extraordinario,extraordinario_cents) values ('${A}','gasto',100,'2026-11-03','2026-11-03',true,40)`);
});

test('cor de tag só aceita #RRGGBB', () => {
  fails(() => as(A, `insert into tags(name,color) values ('X','red;background:url(x)')`), /check constraint/);
});

test('visitante não chama a função interna de criar perfil', () => {
  assert.equal(psql('finteste', `select has_function_privilege('anon','public.handle_new_user()','execute')`), 'f');
  assert.equal(psql('finteste', `select has_function_privilege('authenticated','public.handle_new_user()','execute')`), 'f');
});
