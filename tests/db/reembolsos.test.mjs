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
function as(uid, sql) {
  return psql('finteste_reemb', `begin; set local role authenticated; set local request.jwt.claim.sub = '${uid}'; ${sql}; commit;`);
}

before(() => {
  psql('postgres', 'drop database if exists finteste_reemb');
  psql('postgres', 'create database finteste_reemb');
  psqlFile('finteste_reemb', 'tests/db/supabase-stub.sql');
  psqlFile('finteste_reemb', 'supabase/schema.sql');
  psql('finteste_reemb', `insert into auth.users values ('${A}','matheus@x.com'),('${B}','ela@x.com')`);
});

test('compra com minha parte e devolução ligada à compra', () => {
  as(A, `insert into transactions(id,owner_id,kind,amount_cents,description,purchase_date,competence_date,payment,minha_parte_cents)
         values ('aaaaaaaa-0000-0000-0000-000000000001','${A}','gasto',10000,'Minecraft','2026-11-30','2026-11-30','credito',2500)`);
  as(A, `insert into transactions(owner_id,kind,amount_cents,description,purchase_date,competence_date,reembolso_de)
         values ('${A}','gasto',-5000,'Devolução','2026-11-30','2026-11-30','aaaaaaaa-0000-0000-0000-000000000001')`);
  assert.equal(as(A, "select count(*) from transactions where reembolso_de = 'aaaaaaaa-0000-0000-0000-000000000001'"), '1');
  assert.equal(as(A, "select minha_parte_cents from transactions where id = 'aaaaaaaa-0000-0000-0000-000000000001'"), '2500');
});

test('apagar a compra apaga as devoluções ligadas a ela', () => {
  as(A, "delete from transactions where id = 'aaaaaaaa-0000-0000-0000-000000000001'");
  assert.equal(as(A, "select count(*) from transactions where reembolso_de is not null"), '0');
});

test('minha parte não pode ser negativa', () => {
  assert.throws(() => as(A, `insert into transactions(owner_id,kind,amount_cents,description,purchase_date,competence_date,minha_parte_cents)
    values ('${A}','gasto',100,'x','2026-11-30','2026-11-30',-1)`), /check/);
});

test('a compra de outra pessoa não é lida por quem não é dono', () => {
  as(A, `insert into transactions(id,owner_id,kind,amount_cents,description,purchase_date,competence_date)
         values ('bbbbbbbb-0000-0000-0000-000000000002','${A}','gasto',3000,'Dela?','2026-11-30','2026-11-30')`);
  assert.equal(as(B, "select count(*) from transactions where id = 'bbbbbbbb-0000-0000-0000-000000000002'"), '0');
});

test('migração 008 roda sobre o banco antigo e pode ser repetida', () => {
  psql('postgres', 'drop database if exists finteste_reemb_mig');
  psql('postgres', 'create database finteste_reemb_mig');
  psqlFile('finteste_reemb_mig', 'tests/db/supabase-stub.sql');
  // Banco antigo: schema sem as colunas novas.
  const antigo = readFileSync('tests/db/schema-antigo.sql', 'utf8');
  execFileSync('psql', ['-h', PG.host, '-p', PG.port, '-U', 'postgres', '-d', 'finteste_reemb_mig', '-v', 'ON_ERROR_STOP=1', '-q'],
    { input: antigo, stdio: ['pipe', 'pipe', 'pipe'] });
  psqlFile('finteste_reemb_mig', 'supabase/migracao-008-reembolsos.sql');
  psqlFile('finteste_reemb_mig', 'supabase/migracao-008-reembolsos.sql');
  assert.equal(psql('finteste_reemb_mig', "select count(*) from information_schema.columns where table_name='transactions' and column_name in ('minha_parte_cents','reembolso_de')"), '2');
});
