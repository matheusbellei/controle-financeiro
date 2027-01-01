// Service worker do app instalável (PWA).
// - A página (index.html) vem sempre da internet primeiro, para pegar a versão nova; sem internet, usa a cópia guardada.
// - Ícones, fontes, bibliotecas (lib/), css/, js/ e temas/ vêm da cópia guardada, e são atualizados em segundo plano.
// Mudou algo em css/ ou js/? Suba o número daqui e o "?v=" do index.html juntos: a página nova não pode abrir com o estilo antigo.
// Imagem de temas/ que mudar ganha outro nome de arquivo.
// - Dados do Supabase e envios (POST, PATCH...) nunca passam pelo cache.
// - Mostra o lembrete diário (notificação push) e abre o app quando a pessoa toca nele.
const VERSAO = 7;
const CACHE = `financas-v${VERSAO}`;
const ESSENCIAIS = ['./', './index.html', './manifest.json', './icone-neutro-192.png', './icone-neutro-512.png',
  './lib/supabase-2.45.4.js', './lib/chart-4.4.1.js',
  ...['css/temas-cores.css', 'css/temas-estampas.css', 'css/temas.css', 'css/movimento.css', 'js/temas.js', 'js/cenas.js', 'js/movimento.js'].map((f) => `./${f}?v=${VERSAO}`)];

function estrategia(req, origem) {
  const url = new URL(req.url);
  if (req.method !== 'GET') return 'ignorar';
  if (url.hostname.endsWith('supabase.co')) return 'ignorar';
  if (req.mode === 'navigate') return 'rede-primeiro';
  if (url.origin === origem && (url.pathname.endsWith('/') || url.pathname.endsWith('.html'))) return 'rede-primeiro';
  return 'cache-primeiro';
}

async function redePrimeiro(req) {
  const cache = await caches.open(CACHE);
  try {
    const resp = await fetch(req);
    if (resp && resp.ok) cache.put(req, resp.clone());
    return resp;
  } catch (e) {
    return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
  }
}

async function cachePrimeiro(req) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(req);
  const buscar = fetch(req).then((resp) => {
    if (resp && (resp.ok || resp.type === 'opaque')) cache.put(req, resp.clone());
    return resp;
  }).catch(() => guardada);
  return guardada || buscar;
}

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});

// Só apaga versões antigas deste app: o cofre do lembrete e os caches de outros apps do mesmo endereço ficam.
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => /^financas-v\d+$/.test(n) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const tipo = estrategia(ev.request, self.location && self.location.origin);
  if (tipo === 'rede-primeiro') ev.respondWith(redePrimeiro(ev.request));
  else if (tipo === 'cache-primeiro') ev.respondWith(cachePrimeiro(ev.request));
});

// ---------- lembrete diário (push) ----------
self.addEventListener('push', (ev) => {
  let d = {};
  try { d = (ev.data && ev.data.json()) || {}; } catch (e) { d = { corpo: ev.data ? ev.data.text() : '' }; }
  ev.waitUntil(self.registration.showNotification(d.titulo || 'Finanças pessoais', {
    body: d.corpo || 'Hora de lançar os gastos do dia.',
    // "icon" transparente: sem ele o Chrome desenha um círculo cinza com a letra do site (ícone fantasma) ao lado da notificação;
    // com o logo do app, ele aparecia duas vezes. O PNG transparente ocupa o lugar e não mostra nada.
    icon: './icone-transparente.png',
    badge: './icone-notificacao.png', // barra de status do Android: forma branca em fundo transparente
    tag: 'lembrete-diario',
    renotify: true,
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const escopo = self.registration.scope;
  const alvo = new URL((ev.notification.data && ev.notification.data.url) || './', escopo).href;
  ev.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
    const aberta = janelas.find((j) => j.url.startsWith(escopo) && 'focus' in j);
    return aberta ? aberta.focus() : clients.openWindow(alvo);
  }));
});

// ---------- inscrição trocada pelo navegador (segundo plano, sem abrir o app) ----------
// O Chrome às vezes renova a inscrição do aparelho e avisa aqui. O service worker cria/pega a nova e pede à
// função que troque o endereço antigo pelo novo (o antigo é a prova; não precisa de login).
// O app guarda o último endereço registrado neste cofre, para quando o navegador não informa o antigo.
const FUNCAO_LEMBRETE = 'https://qtgkpnejimlrkjdhrqfh.supabase.co/functions/v1/lembrete-diario';
const COFRE = 'financas-inscricao';
const CHAVE_COFRE = './__inscricao';

async function lerGuardado() {
  try { const r = await (await caches.open(COFRE)).match(CHAVE_COFRE); return r ? await r.json() : {}; } catch (e) { return {}; }
}
async function guardar(endpoint) {
  try { await (await caches.open(COFRE)).put(CHAVE_COFRE, new Response(JSON.stringify({ endpoint }))); } catch (e) { /* ignora */ }
}

async function trocarInscricao(ev) {
  const antigo = (ev.oldSubscription && ev.oldSubscription.endpoint) || (await lerGuardado()).endpoint;
  if (!antigo) return;
  let nova = ev.newSubscription || await self.registration.pushManager.getSubscription();
  if (!nova) {
    const { chave } = await (await fetch(FUNCAO_LEMBRETE)).json();
    if (!chave) return;
    nova = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
  }
  const j = nova.toJSON();
  if (j.endpoint === antigo) return;
  const r = await fetch(FUNCAO_LEMBRETE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ acao: 'trocar', antigo, nova: { endpoint: j.endpoint, keys: j.keys } }),
  });
  if (r.ok) await guardar(j.endpoint);
}

self.addEventListener('pushsubscriptionchange', (ev) => {
  ev.waitUntil(trocarInscricao(ev).catch(() => { /* sem rede: o app se reconecta ao abrir */ }));
});
