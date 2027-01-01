// Temas: a lista de js/temas.js, as paletas de css/temas-cores.css e as cenas de temas/ têm de combinar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const raiz = new URL('../', import.meta.url);
const ler = (f) => readFileSync(new URL(f, raiz));
function carregar(guardado = {}) {
  const ctx = { document: { documentElement: { dataset: {} } }, window: {}, JSON, Math,
    localStorage: { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; } } };
  vm.createContext(ctx);
  vm.runInContext(`${ler('js/temas.js')}\nObject.assign(globalThis, { TEMAS, DESENHOS, EM_PIXEL, LETRAS });`, ctx);
  return ctx;
}
const J = (x) => JSON.parse(JSON.stringify(x)); // objetos de outro contexto não passam no deepEqual

test('cada cor da lista tem paleta clara e escura, com as mesmas variáveis', () => {
  const css = ler('css/temas-cores.css').toString(), { TEMAS } = carregar();
  const nomes = (bloco) => [...bloco.matchAll(/(--(?!arte-)[\w-]+):/g)].map((m) => m[1]).sort().join(' '); // --arte-*: claro e escuro usam a mesma imagem
  let total = 0;
  for (const t of TEMAS) {
    const doTema = new Set();
    for (const [cor] of t.cores) {
      const base = `[data-visual="${t.id}"][data-cor="${cor}"]`;
      const claro = css.split('\n').find((l) => l.startsWith(`${base} {`)), escuro = css.split('\n').find((l) => l.startsWith(`${base}[data-tema="escuro"]`));
      assert.ok(claro && escuro, `${t.id} ${cor}: falta a paleta`);
      doTema.add(nomes(claro)); doTema.add(nomes(escuro)); total += 2;
    }
    assert.equal(doTema.size, 1, `${t.id}: paletas com variáveis diferentes`);
  }
  assert.equal(total, 78);
});

test('cada cor dos temas em pixel tem a cena do celular e a larga, no tamanho que o app espera', () => {
  const { TEMAS, EM_PIXEL } = carregar();
  for (const t of TEMAS.filter((x) => EM_PIXEL.includes(x.id))) for (const [cor] of t.cores) for (const [nome, l] of [['topo', 195], ['larga', 960]]) {
    const f = `temas/${t.id}-${cor}-${nome}.png`;
    assert.ok(existsSync(new URL(f, raiz)), f);
    const b = ler(f);
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [l, 148], f);
  }
});

test('cada cor dos temas em pixel tem as tiras da cena viva: celular e larga, de dia e de noite', () => {
  const { TEMAS, EM_PIXEL } = carregar();
  const ACONTECE = { reino: 28, castelo: 56, biblioteca: 44 }; // quadros do acontecimento, depois dos 24 da volta (js/cenas.js)
  for (const t of TEMAS.filter((x) => EM_PIXEL.includes(x.id))) for (const [cor] of t.cores) for (const [nome, largura] of [['topo', 195], ['larga', 960]]) for (const hora of ['dia', 'noite']) {
    const f = `temas/${t.id}-${cor}-${nome}-${hora}.webp`, b = ler(f);
    assert.equal(b.toString('latin1', 12, 16), 'VP8L', `${f}: WebP sem perda`);
    const n = b.readUInt32LE(21); // largura - 1 e altura - 1, em 14 bits cada
    assert.deepEqual([(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1], [largura, 74 * (24 + ACONTECE[t.id])], f);
  }
});

test('as letras de cada tema estão nos links da página', () => {
  const html = ler('index.html').toString(), { LETRAS } = carregar();
  for (const f of Object.values(LETRAS).flat()) assert.ok(html.includes(`family=${f.replaceAll(' ', '+')}`), f);
});

test('escolha guardada: só vale o que existe; o resto volta ao Café ou à primeira cor', () => {
  const { conferirVisual } = carregar();
  const cafe = { tema: 'cafe', cor: '', desenho: '' };
  for (const ruim of [null, undefined, {}, 'castelo', { tema: 'nada' }, { tema: '"><script>' }]) assert.deepEqual(J(conferirVisual(ruim)), cafe);
  assert.deepEqual(J(conferirVisual({ tema: 'castelo', cor: 'rubi', desenho: 'petala' })), { tema: 'castelo', cor: 'rubi', desenho: '' });
  assert.deepEqual(J(conferirVisual({ tema: 'castelo', cor: 'laranja' })), { tema: 'castelo', cor: 'ametista', desenho: '' });
  assert.deepEqual(J(conferirVisual({ tema: 'azulejo', cor: 'jade', desenho: 'x' })), { tema: 'azulejo', cor: 'jade', desenho: 'petala' });
  assert.deepEqual(J(carregar({ 'financas-visual': '{quebrado' }).lerVisual()), cafe);
});

test('Formas e Sumi-ê: as folhas e as flores se enchem conforme o mês passa', () => {
  const { desenhoDoTopo } = carregar();
  const abertas = (tema, passou) => (desenhoDoTopo(tema, '', passou).match(tema === 'sumi' ? /class="flor aberta"/g : /class="folha cheia"/g) || []).length;
  for (const tema of ['sumi', 'formas']) assert.deepEqual([0, 0.5, 1].map((x) => abertas(tema, x)), [0, 5, 9], tema);
});
