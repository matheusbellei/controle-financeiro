// Temas do app: a lista, os desenhos em vetor e a escolha guardada neste aparelho.
// São os mesmos da agenda-estudos: cores em css/temas-cores.css, desenhos pequenos em css/temas-estampas.css.
// O que cada tela ganha fica em css/temas.css; as cenas em pixel, na pasta temas/. O <head> do index.html aplica a escolha antes de pintar.

// Cada cor: id, nome e três amostras para o botão. As cores de verdade ficam em css/temas-cores.css.
const TEMAS = [
  { id: 'azulejo', nome: 'Azulejos', cores: [
    ['petroleo', 'Petróleo', ['#016374', '#6AC2C6', '#D8B260']], ['cobalto', 'Cobalto', ['#254EB4', '#67BAF3', '#DCB22A']],
    ['noite', 'Noite', ['#2E3165', '#C4AF83', '#D7B07B']], ['lavanda', 'Lavanda', ['#624497', '#CB9FD5', '#D9B15A']],
    ['ameixa', 'Ameixa', ['#7D3A79', '#DB9BB9', '#E1AD63']], ['pitanga', 'Pitanga', ['#991B5D', '#F19393', '#15D2CA']],
    ['rose', 'Rosé', ['#8F344B', '#E29C9B', '#87BAFD']], ['barro', 'Barro', ['#8F3A14', '#D7A677', '#54C9E3']],
    ['acafrao', 'Açafrão', ['#755000', '#C2B171', '#80BDFB']], ['oliva', 'Oliva', ['#575E00', '#BDB376', '#F1A084']],
    ['jade', 'Jade', ['#006850', '#6DC3B8', '#EBA66D']], ['grafite', 'Grafite', ['#525960', '#ACB2B7', '#BBB7AE']],
  ] },
  { id: 'castelo', nome: 'Castelo', cores: [
    ['ametista', 'Ametista', ['#4B346F', '#644492', '#E1D9F4']], ['rubi', 'Rubi', ['#6D2734', '#903445', '#F6D4D7']],
    ['safira', 'Safira', ['#203F7C', '#2A54A4', '#CFDFFB']], ['esmeralda', 'Esmeralda', ['#005034', '#016946', '#CBE6D7']],
    ['corvo', 'Corvo', ['#3F424C', '#545765', '#DCDEE3']],
  ] },
  { id: 'reino', nome: 'Reino dos dragões', cores: [
    ['aurora', 'Aurora', ['#373E6C', '#49528F', '#D8DDF3']], ['vulcao', 'Vulcão', ['#66302A', '#873F37', '#F2D7D3']],
    ['floresta', 'Floresta', ['#0B4F38', '#09684B', '#CEE4D9']], ['gelo', 'Gelo', ['#00486A', '#005F8A', '#CBE2F1']],
    ['ouro', 'Ouro', ['#583C10', '#745014', '#E9DCCB']],
  ] },
  { id: 'biblioteca', nome: 'Biblioteca do mago', cores: [
    ['safira', 'Safira', ['#224271', '#2D5796', '#D0DFF5']], ['ametista', 'Ametista', ['#4E3468', '#67458A', '#E3D9F1']],
    ['esmeralda', 'Esmeralda', ['#074F35', '#036946', '#CDE5D8']], ['rubi', 'Rubi', ['#692B37', '#8B394A', '#F4D5D9']],
    ['ambar', 'Âmbar', ['#5E3905', '#7C4B02', '#ECDBC9']],
  ] },
  { id: 'formas', nome: 'Formas', cores: [
    ['terra', 'Terra', ['#D2693A', '#8A5A40', '#B3A06C']], ['salvia', 'Sálvia', ['#CC8A55', '#5F7A63', '#A9BDA0']],
    ['oceano', 'Oceano', ['#E2A15C', '#3F6784', '#9DBCCB']], ['lavanda', 'Lavanda', ['#E08E79', '#75608F', '#BFAED0']],
    ['rosa', 'Rosa', ['#C9564F', '#8E4A55', '#DDA79F']], ['grafite', 'Grafite', ['#5A5B60', '#8C8D90', '#C6C6C4']],
  ] },
  { id: 'sumi', nome: 'Sumi-ê', cores: [
    ['sumi', 'Sumi', ['#26241F', '#C2402F', '#DFDDD7']], ['indigo', 'Índigo', ['#22305A', '#D9775F', '#D5DCE6']],
    ['matcha', 'Matcha', ['#2C3A21', '#C46A4A', '#DADDCD']], ['sakura', 'Sakura', ['#472B39', '#DF7F9C', '#E7D8DC']],
    ['momiji', 'Momiji', ['#4A2E1F', '#D45F2A', '#E7D8CD']], ['ume', 'Ume', ['#3A2547', '#B0457F', '#E1D7E2']],
  ] },
];
// Os quatro desenhos do tema Azulejos.
const DESENHOS = [['petala', 'Pétala'], ['estrela', 'Estrela'], ['escama', 'Escama'], ['ladrilho', 'Ladrilho']];
const EM_PIXEL = ['castelo', 'reino', 'biblioteca'];
// As letras de cada tema (e, nos Azulejos, de cada desenho), para baixá-las antes de mostrar o tema.
const LETRAS = { cafe: ['Inter', 'Fraunces'], castelo: ['Grenze', 'Grenze Gotisch', 'Jersey 10'], reino: ['Alegreya Sans', 'Jersey 10'], biblioteca: ['Bitter', 'Jersey 10'],
  formas: ['Outfit'], sumi: ['Zen Kaku Gothic New', 'Shippori Mincho'], petala: ['Nunito', 'Young Serif'], estrela: ['Nunito', 'El Messiri'], escama: ['Nunito', 'Gabriela'], ladrilho: ['Jost'] };

// ---------- desenhos em vetor (Azulejos, Formas e Sumi-ê) ----------
// As cores vêm das variáveis do tema.
const umaCasa = (v) => v.toFixed(1);

// Azulejos: módulo de 48 px com cinco camadas de cor e o rejunte.
const MODULO = 48;
function camadasDoAzulejo(desenho) {
  const L = ['', '', '', '', '', ''];
  const estrela = (x, y, R, r) => {
    let d = '';
    for (let k = 0; k < 16; k++) { const a = (Math.PI * k) / 8, q = k % 2 ? r : R; d += `${k ? 'L' : 'M'}${umaCasa(x + q * Math.cos(a))} ${umaCasa(y + q * Math.sin(a))}`; }
    return `${d}z`;
  };
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) {
    const x = i * 48, y = j * 48, m = x + 24, n = y + 24;
    if (desenho === 'estrela') {
      L[0] += estrela(m, n, 22.5, 17.2); L[1] += estrela(m, n, 13, 9.9);
      L[4] += `${estrela(m, n, 5.5, 4.2)}M${x} ${y - 9}l9 9l-9 9l-9 -9z`; L[2] += `M${x} ${y - 4}l4 4l-4 4l-4 -4z`;
    } else if (desenho === 'escama') {
      for (const r of [0, 1]) {
        const cx = x + r * 24, cy = y + r * 24;
        L[r] += `M${cx - 24} ${cy}A24 24 0 0 0 ${cx + 24} ${cy}A24 24 0 0 1 ${cx} ${cy - 24}A24 24 0 0 1 ${cx - 24} ${cy}z`;
        L[r ? 2 : 3] += `M${cx - 14} ${cy + 1}A14 14 0 0 0 ${cx + 14} ${cy + 1}z`; L[4] += `M${cx - 6} ${cy + 1}A6 6 0 0 0 ${cx + 6} ${cy + 1}z`;
      }
    } else {
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L[0] += `M${m + 3 * a} ${n + 3 * b}Q${m + 21 * a} ${n + 3 * b} ${m + 20 * a} ${n + 20 * b}Q${m + 3 * a} ${n + 21 * b} ${m + 3 * a} ${n + 3 * b}z`;
      L[1] += `M${m} ${y + 3}l5 7l-5 7l-5 -7zM${m} ${y + 45}l5 -7l-5 -7l-5 7zM${x + 3} ${n}l7 5l7 -5l-7 -5zM${x + 45} ${n}l-7 5l-7 -5l7 -5z`;
      L[4] += `M${x} ${y - 5}l5 5l-5 5l-5 -5z`;
    }
    if (desenho !== 'escama') L[5] += `M${x} ${y}h48v48`;
  }
  return L;
}
function ladrilho(i, j) {
  let s = '';
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const X = a * 24, Y = b * 24, k = (a + 2 * b + i + j) % 4;
    const p = (cor, d) => { s += `<path d="${d}" fill="var(--${cor})"/>`; };
    if (k === 0) { p('petala', `M${X} ${Y}h24a24 24 0 0 1 -24 24z`); p('miolo', `M${X} ${Y}h11a11 11 0 0 1 -11 11z`); }
    else if (k === 1) { p('miolo', `M${X} ${Y}h24v24h-24z`); p('petala', `M${X} ${Y + 24}a12 12 0 0 1 24 0z`); }
    else if (k === 2) p('extra', `M${X + 24} ${Y + 24}h-24a24 24 0 0 1 24 -24z`);
    else { p('petala', `M${X} ${Y}h24v24h-24z`); p('extra', `M${X + 4} ${Y + 12}a8 8 0 0 1 16 0a8 8 0 0 1 -16 0z`); }
  }
  return `${s}<path d="M0 0h48v48" fill="none" stroke="var(--linha)"/>`;
}
const CORES_DAS_CAMADAS = ['petala', 'miolo', 'petala', 'miolo', 'extra'];
// O desenho de uma peça (a de coluna i e linha j; só no Ladrilho elas mudam de uma para outra).
function pecaDeAzulejo(desenho, i = 0, j = 0) {
  if (desenho === 'ladrilho') return ladrilho(i % 4, j % 4);
  return camadasDoAzulejo(desenho).map((d, k) => (k < 5 ? `<path d="${d}" fill="var(--${CORES_DAS_CAMADAS[k]})"/>` : `<path d="${d}" fill="none" stroke="var(--linha)"/>`)).join('');
}
let serieDoPadrao = 0; // cada desenho repetido precisa do próprio id na página
function azulejos(desenho) {
  const id = `azulejo-${serieDoPadrao++}`;
  // No Ladrilho o giro das peças só se repete a cada quatro módulos.
  const n = desenho === 'ladrilho' ? 4 : 1;
  let pecas = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pecas += `<g transform="translate(${i * MODULO} ${j * MODULO})">${pecaDeAzulejo(desenho, i, j)}</g>`;
  return `<svg class="azulejos" width="100%" height="100%" aria-hidden="true"><defs><pattern id="${id}" width="${n * MODULO}" height="${n * MODULO}" patternUnits="userSpaceOnUse">${pecas}</pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
}

// As mesmas peças, uma a uma, para a onda que passa virando cada azulejo (js/cenas.js). O verso leva as cores trocadas.
function azulejosSoltos(desenho, largura, altura) {
  const id = `solto-${serieDoPadrao++}`, n = desenho === 'ladrilho' ? 4 : 1; // quantas peças diferentes, em cada direção
  const um = (q) => Array.from({ length: q }, (_, k) => k);
  const moldes = um(n).flatMap((i) => um(n).map((j) => `<g id="${id}-${i}-${j}"><rect width="${MODULO}" height="${MODULO}" fill="var(--heroi)"/>${pecaDeAzulejo(desenho, i, j)}</g>`)).join('');
  const colunas = Math.ceil(largura / MODULO), passo = Math.min(90, 1600 / colunas); // a onda atravessa a parede em até 1,6 s
  const pecas = um(colunas).flatMap((i) => um(Math.ceil(altura / MODULO)).map((j) => {
    const molde = `<use href="#${id}-${i % n}-${j % n}"`;
    return `<svg x="${i * MODULO}" y="${j * MODULO}" width="${MODULO}" height="${MODULO}"><g class="peca" style="--d:${Math.round(i * passo + j * 110)}ms">${molde}/>${molde} class="verso"/></g></svg>`;
  })).join('');
  return `<svg width="100%" height="100%" aria-hidden="true"><defs>${moldes}</defs>${pecas}</svg>`;
}

// Formas: sol, morros e um ramo cujas folhas se enchem conforme o mês passa.
// Cada folha balança presa pela base (transform-origin); ver css/temas.css.
function folhaDoRamo(x, y, graus, s, cheia, i) {
  const a = (graus * Math.PI) / 180;
  const P = (u, v) => `${umaCasa(x + s * (u * Math.cos(a) - v * Math.sin(a)))} ${umaCasa(y + s * (u * Math.sin(a) + v * Math.cos(a)))}`;
  return `<g class="folha${cheia ? ' cheia' : ''}" style="transform-origin:${umaCasa(x)}px ${umaCasa(y)}px; --i:${i}"><path d="M${P(0, 0)}C${P(5, -10)} ${P(20, -11)} ${P(29, 0)}C${P(20, 11)} ${P(5, 10)} ${P(0, 0)}z" fill="${cheia ? 'var(--tinta)' : 'none'}" stroke="var(--tinta)" stroke-width="1.6"/><path d="M${P(0, 0)}L${P(22, 0)}" stroke="var(--${cheia ? 'papel' : 'tinta'})"/></g>`;
}
function ramo(n, cheias, [[x0, y0], [x1, y1], [x2, y2]], s) {
  let o = `<path d="M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="var(--tinta)" stroke-width="2.2" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (0.88 * i) / (n - 1);
    const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2;
    const g = (Math.atan2(2 * (1 - t) * (y1 - y0) + 2 * t * (y2 - y1), 2 * (1 - t) * (x1 - x0) + 2 * t * (x2 - x1)) * 180) / Math.PI;
    o += folhaDoRamo(x, y, i === n - 1 ? g : g + (i % 2 ? 52 : -52), s * (1.05 - 0.3 * t), i < cheias, i);
  }
  return o;
}

// Sumi-ê: montanhas em aguada e um galho de ameixeira cujas flores se abrem conforme o mês passa.
function serra(y, amp, base, x0, x1, fases, passo = 9) {
  const pts = [];
  for (let x = x0; x <= x1 + 2 * passo; x += passo) {
    const ent = Math.min(1, (x - x0) / 90);
    pts.push([x, base - (base - y + amp * fases.reduce((s, [f, g, a]) => s + a * Math.sin(f * x + g), 0)) * ent]);
  }
  let d = `M${x0} ${base}`;
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i]; d += `Q${umaCasa(a)} ${umaCasa(b)} ${umaCasa((a + c) / 2)} ${umaCasa((b + e) / 2)}`; }
  return `${d}V${base}z`;
}
function flor(x, y, s, aberta, i) {
  const g = (dentro) => `<g class="flor${aberta ? ' aberta' : ''}" style="transform-origin:${x}px ${y}px; --i:${i}">${dentro}</g>`;
  if (!aberta) return g(`<circle cx="${x}" cy="${y}" r="${umaCasa(s * 0.62)}" fill="var(--papel)" stroke="var(--sol)" stroke-width="1.5"/>`);
  let o = '';
  for (let k = 0; k < 5; k++) { const a = ((-90 + 72 * k) * Math.PI) / 180; o += `<circle cx="${umaCasa(x + s * 0.72 * Math.cos(a))}" cy="${umaCasa(y + s * 0.72 * Math.sin(a))}" r="${umaCasa(s * 0.56)}" fill="var(--sol)"/>`; }
  return g(`${o}<circle cx="${x}" cy="${y}" r="${umaCasa(s * 0.26)}" fill="var(--papel)"/>`);
}
const GALHO = '<path d="M392 20C366 26 352 40 328 42C300 45 284 58 262 60C246 62 236 70 222 72C238 74 250 68 264 65C286 62 302 52 330 48C352 46 368 36 392 32z" fill="var(--tinta)"/><path d="M330 45C322 58 318 66 306 78C320 70 328 60 336 46zM352 40C352 58 360 68 362 84C366 68 360 56 360 38zM286 57C280 48 270 44 262 36C268 48 276 54 280 60z" fill="var(--tinta)"/>';
const FLORES = [[224, 71], [246, 64], [263, 37], [276, 62], [302, 80], [312, 50], [336, 62], [361, 84], [352, 34]];
const montanhas = (x0, x1) => `<g fill="var(--tinta)"><path d="${serra(92, 9, 148, x0, x1, [[0.016, 1.4, 1], [0.05, 3.8, 0.45], [0.17, 0.4, 0.14]])}" opacity=".13"/><path d="${serra(110, 8, 148, x0 + 30, x1, [[0.014, 5.8, 1], [0.045, 4.2, 0.45], [0.14, 2, 0.14]])}" opacity=".22"/><path d="${serra(128, 6, 148, x0 + 70, x1, [[0.023, 4.4, 1], [0.062, 5.6, 0.45], [0.15, 0.2, 0.14]])}" opacity=".5"/></g>`;
// O carimbo leva 金, "ouro" e também "dinheiro" em japonês.
const SELO_OURO = '<svg class="arte-selo" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 2L22 3Q25 13 24 23L4 24Q1 13 3 2z" fill="var(--sol)"/><text x="13" y="19.4" text-anchor="middle" fill="#FFF9F0" font-family="\'Shippori Mincho\', serif" font-weight="700" font-size="17">金</text></svg>';

// Faixa do topo (Mês, entrada e amostras). `passou` = parte do mês que já passou, de 0 a 1.
// Os temas em pixel usam as imagens da pasta temas/, aplicadas pelo css/temas.css.
// Cada camada que se mexe (sol, morros, ramo, galho) é um <svg> inteiro: assim o navegador a move sem repintar as outras.
const canto = (classe, desenho) => `<svg class="arte-canto ${classe}" viewBox="0 0 390 148" aria-hidden="true">${desenho}</svg>`;
const morro = (d, cor) => `<svg class="arte-larga" viewBox="0 0 1200 148" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="var(--morro-${cor})"/></svg>`;
function desenhoDoTopo(tema, desenho, passou = 1) {
  const cheias = Math.round(9 * passou);
  if (tema === 'azulejo') return azulejos(desenho);
  if (tema === 'formas') {
    return `${morro('M0 148V124C130 96 260 132 420 116C560 102 660 132 800 112C930 94 1060 116 1200 92V148z', 'b')}${canto('sol', '<circle cx="304" cy="70" r="54" fill="var(--sol)"/>')}`
      + `${canto('so-celular morro', '<path d="M150 148C176 104 214 118 246 108C292 92 318 122 348 98C364 85 378 82 390 84V148z" fill="var(--morro-b)"/>')}${morro('M0 148V140C180 122 360 144 560 132C760 120 960 142 1200 122V148z', 'a')}`
      + `${canto('so-celular morro', '<path d="M196 148C232 122 268 140 306 130C340 121 362 128 390 118V148z" fill="var(--morro-a)"/>')}${canto('ramo', ramo(9, cheias, [[206, 150], [262, 118], [352, 34]], 0.92))}`;
  }
  if (tema === 'sumi') {
    return `<svg class="arte-larga" viewBox="0 0 1200 148" preserveAspectRatio="none" aria-hidden="true">${montanhas(260, 1200)}</svg>${canto('so-celular morro', montanhas(120, 390))}`
      + `${canto('ramo', GALHO + FLORES.map(([x, y], i) => flor(x, y, 8.5, i < cheias, i)).join(''))}${SELO_OURO}${[0, 1, 2, 3, 4].map((i) => `<i class="petala" style="--i:${i}"></i>`).join('')}`;
  }
  return '';
}

// ---------- cores para os gráficos ----------
// O canvas não entende var() nem oklch(from ...): um elemento de prova resolve a cor, e um pixel pintado com ela dá o rgb().
let provaDeCor = null;
function corParaCanvas(css) {
  if (!provaDeCor) provaDeCor = { el: document.body.appendChild(Object.assign(document.createElement('i'), { hidden: true })), px: Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }) };
  const { el, px } = provaDeCor;
  if (!CSS.supports('color', css)) return '';
  el.style.color = css;
  px.clearRect(0, 0, 1, 1); px.fillStyle = getComputedStyle(el).color; px.fillRect(0, 0, 1, 1);
  const [r, g, b] = px.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

// ---------- a escolha deste aparelho ----------
const raiz = document.documentElement;
const guardado = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } };

function lerTema() { return guardado('tema') || 'auto'; }
function temaEscuroAtivo() {
  const t = lerTema();
  return t === 'escuro' || (t === 'auto' && !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
}
// Aceita só tema, cor e desenho que existem; o que faltar fica com o primeiro da lista. Sem tema: Café, o de sempre.
function conferirVisual(v) {
  const tema = TEMAS.find((t) => t.id === (v && v.tema));
  if (!tema) return { tema: 'cafe', cor: '', desenho: '' };
  const cor = (tema.cores.find(([id]) => id === v.cor) || tema.cores[0])[0];
  const desenho = tema.id === 'azulejo' ? (DESENHOS.find(([id]) => id === v.desenho) || DESENHOS[0])[0] : '';
  return { tema: tema.id, cor, desenho };
}
let visualSemGuardar = null; // sem armazenamento, a escolha vale só nesta abertura
function lerVisual() {
  try { return conferirVisual(visualSemGuardar || JSON.parse(guardado('financas-visual') || 'null')); } catch (e) { return conferirVisual(null); }
}
function temTema() { return 'visual' in raiz.dataset; }

function aplicarTema() {
  const t = lerTema(), v = lerVisual(), efetivo = temaEscuroAtivo() ? 'escuro' : 'claro';
  // No Café automático quem decide é o CSS (prefers-color-scheme); nos outros temas, as cores precisam saber qual dos dois vale.
  if (t !== 'auto' || v.cor) raiz.dataset.tema = efetivo; else delete raiz.dataset.tema;
  for (const [atributo, valor] of [['visual', v.cor && v.tema], ['cor', v.cor], ['desenho', v.desenho]]) {
    if (valor) raiz.dataset[atributo] = valor; else delete raiz.dataset[atributo];
  }
  const enfeite = document.getElementById('cabecalho-enfeite');
  if (enfeite) enfeite.innerHTML = v.tema === 'azulejo' ? azulejos(v.desenho) : '';
  pintarBarra();
}
// A barra do celular (hora e bateria) continua a cor do alto da tela: a da cena no Mês e na entrada, a do cabeçalho nas outras.
function pintarBarra() {
  const estilo = getComputedStyle(raiz);
  const cor = (estilo.getPropertyValue('--barra-do-celular') || estilo.getPropertyValue('--barra')).trim();
  if (!cor) return;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', cor);
  guardar('financas-barra', cor); // o <head> já abre o app com ela
}
function escolherTema(t) { guardar('tema', t); aplicarTema(); }
// O que precisa chegar antes de o tema aparecer inteiro: letras (normal e forte) e a cena em pixel.
function prepararVisual(v) {
  const letras = (LETRAS[v.desenho] || LETRAS[v.tema]).flatMap((f) => [document.fonts.load(`500 16px "${f}"`), document.fonts.load(`700 16px "${f}"`)]);
  if (!EM_PIXEL.includes(v.tema)) return letras;
  const cena = new Image();
  cena.src = `temas/${v.tema}-${v.cor}-${window.innerWidth > 390 ? 'larga' : 'topo'}.png`;
  return [...letras, cena.decode()];
}
// Quanto o app se mexe: "tudo", "uso" ou "nada". Sem escolha, quem pede menos movimento no aparelho começa em "nada".
function escolherMov(nivel) { guardar('financas-animacoes', nivel); raiz.dataset.mov = nivel; }
function escolherVisual(escolha) {
  const v = conferirVisual(escolha);
  visualSemGuardar = v;
  guardar('financas-visual', JSON.stringify(v));
  aplicarTema();
}
