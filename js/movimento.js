// Movimentos de uso: o que depende do que mudou na tela. O resto (toque, janela, menu, campos) está em css/movimento.css.
// Nada aqui impede o toque nem atrasa a gravação: a tela já está pronta, e o movimento só mostra de onde cada coisa veio.
const Mov = (() => {
  const SAI = 'cubic-bezier(.23, 1, .32, 1)', VAI = 'cubic-bezier(.77, 0, .175, 1)';
  const ligado = () => document.documentElement.dataset.mov !== 'nada' && !document.hidden;
  const animar = (el, quadros, opcoes) => (el && ligado() ? el.animate(quadros, { duration: 220, easing: SAI, ...opcoes }) : null);
  const naTela = (r) => r.bottom > -120 && r.top < window.innerHeight + 120;

  // ---------- telas ----------
  // sentido: 1 vem da direita, -1 da esquerda, 0 sobe. `cascata`: na primeira vez, os cartões chegam um depois do outro.
  // `desde`: a entrada começou nesse instante, com outro conteúdo; este aqui a continua.
  function entrar(el, { sentido = 0, cascata = false, menos = null, desde = performance.now() } = {}) {
    const passou = performance.now() - desde, duration = cascata ? 420 : menos ? 260 : 200;
    if (!ligado() || passou >= duration) return;
    const partes = [...el.children].filter((c) => !c.hidden && !(menos && c.matches(menos)));
    partes.slice(0, 8).forEach((c, i) => animar(c, [{ opacity: 0, transform: sentido ? `translateX(${sentido * (menos ? 34 : 14)}px)` : `translateY(${cascata ? 18 : 8}px)` }, { opacity: 1, transform: 'none' }],
      { duration, delay: (cascata ? i * 45 : 0) - passou, fill: 'backwards' }));
  }
  // O nome do mês troca na hora do toque, antes de os dados chegarem.
  function trocarTexto(el, texto, sentido) {
    if (!el || el.textContent === texto) return;
    el.textContent = texto;
    animar(el, [{ opacity: 0, transform: `translateX(${sentido * 22}px)` }, { opacity: 1, transform: 'none' }], { duration: 220 });
  }
  // A marca da barra de baixo fica atrás do ícone da tela aberta.
  function marcarNav(nav) {
    const alvo = nav.querySelector('.ativo .ti');
    let marca = nav.querySelector('.nav-marca');
    const nova = !marca;
    if (nova) { marca = document.createElement('span'); marca.className = 'nav-marca'; nav.prepend(marca); }
    if (!alvo || !alvo.offsetWidth) return;
    const a = alvo.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (nova) marca.style.transition = 'none';
    Object.assign(marca.style, { width: `${alvo.offsetWidth}px`, height: `${alvo.offsetHeight}px`, transform: `translate(${Math.round(a.left + a.width / 2 - alvo.offsetWidth / 2 - n.left)}px, ${Math.round(a.top + a.height / 2 - alvo.offsetHeight / 2 - n.top - nav.clientTop)}px)` });
    nav.classList.add('com-marca');
    if (nova) { marca.getBoundingClientRect(); marca.style.transition = ''; }
  }

  // ---------- a mesma tela, com dados novos ----------
  // Fotografa antes de redesenhar; depois, cada coisa parte de onde estava.
  const SEM_ROLAR = ['lista-mes', 'grade-ano', 'lista-tags', 'orcamentos', 'orc-tags', 'orc-receitas', 'reemb-lista'];
  const numeros = (raizes) => {
    const m = new Map();
    for (const r of raizes) for (const n of r.querySelectorAll('.num, .lim')) {
      const dono = n.closest('[id]');
      if (SEM_ROLAR.includes(dono.id) || n.closest('#lista-mes')) continue;
      let k = dono.id, i = 0; while (m.has(`${k}:${i}`)) i++;
      m.set(`${k}:${i}`, n);
    }
    return m;
  };
  const barras = (el) => new Map([...el.querySelectorAll('[data-tag] .barra > div, .reemb[data-id] .barra > div')].map((b) => [(b.closest('[data-tag]') || b.closest('[data-id]')).dataset[b.closest('[data-tag]') ? 'tag' : 'id'], b]));
  const topo = (x) => x.getBoundingClientRect().top + window.scrollY;
  function fotografar(...raizes) {
    if (!ligado()) return null;
    const el = raizes[0];
    return {
      numeros: new Map([...numeros(raizes)].map(([k, n]) => [k, rolando.get(n) || n.textContent])),
      barras: new Map([...barras(el)].map(([k, b]) => [k, parseFloat(b.style.width) || 0])),
      grupos: new Map([...el.querySelectorAll('.dia[data-grupo]')].map((g) => [g.dataset.grupo, topo(g)])),
      itens: new Map([...el.querySelectorAll('.item[data-id]')].map((i) => [i.dataset.id, topo(i) - (i.closest('.dia') ? topo(i.closest('.dia')) : 0)])),
      temLista: !!el.querySelector('#lista-mes'),
    };
  }
  function transformar(foto, destaque, ...raizes) {
    if (!foto || !ligado()) return;
    const el = raizes[0];
    for (const [k, n] of numeros(raizes)) if (foto.numeros.has(k)) rolar(n, foto.numeros.get(k));
    for (const [k, b] of barras(el)) {
      const antes = foto.barras.get(k), depois = parseFloat(b.style.width) || 0;
      if (antes !== undefined && depois && Math.abs(antes - depois) > 0.5) animar(b, [{ transform: `scaleX(${antes / depois})` }, { transform: 'none' }], { duration: 520, easing: VAI });
    }
    if (!foto.temLista) return;
    for (const g of el.querySelectorAll('.dia[data-grupo]')) {
      const r = g.getBoundingClientRect(), antes = foto.grupos.get(g.dataset.grupo);
      if (!naTela(r)) continue;
      if (antes === undefined) { if (foto.grupos.size) animar(g, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 300 }); }
      else mover(g, antes - topo(g));
    }
    for (const i of el.querySelectorAll('.item[data-id]')) {
      const novo = !foto.itens.has(i.dataset.id);
      if (!naTela(i.getBoundingClientRect())) continue;
      if (!novo) mover(i, foto.itens.get(i.dataset.id) - (topo(i) - (i.closest('.dia') ? topo(i.closest('.dia')) : 0)));
      if (novo || destaque.has(i.dataset.id)) acender(i, novo);
    }
  }
  function mover(el, de) { if (Math.abs(de) > 1) animar(el, [{ transform: `translateY(${de}px)` }, { transform: 'none' }], { duration: 300 }); }
  // O lançamento que acabou de entrar (ou de mudar) fica aceso por um instante, e a marca da tag salta.
  function acender(item, novo) {
    if (novo) animar(item.querySelector('.item-abrir'), [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 280 });
    animar(item, [{ backgroundColor: 'transparent' }, { backgroundColor: 'color-mix(in srgb, var(--caramelo) 30%, transparent)', offset: 0.14 }, { backgroundColor: 'transparent' }], { duration: 1600, easing: 'ease-out' });
    animar(item.querySelector('.icone-tag'), [{ scale: 0.6 }, { scale: 1.14, offset: 0.55 }, { scale: 1 }], { duration: 420, easing: 'ease-out' });
  }

  // ---------- número que rola ----------
  // Só os algarismos que mudaram giram: para cima quando o valor sobe, para baixo quando desce.
  const rolando = new WeakMap(); // enquanto gira, o texto na tela mistura o velho e o novo: aqui fica o valor de verdade
  const valor = (t) => Number(t.replace(/\D/g, '')) * (/^\s*[-−]/.test(t) ? -1 : 1);
  function rolar(el, antes) {
    const depois = el.textContent;
    if (!ligado() || !antes || antes === depois || !naTela(el.getBoundingClientRect())) return;
    const sobe = valor(depois) > valor(antes) ? 1 : -1, a = [...antes].reverse(), d = [...depois].reverse(), ehNumero = (c) => c >= '0' && c <= '9';
    el.replaceChildren(...d.map((c, i) => {
      if (c === a[i] || !(ehNumero(c) || c === '.')) return document.createTextNode(c);
      const caixa = document.createElement('span'), novo = document.createElement('span'), velho = document.createElement('span');
      const op = { duration: 460, delay: Math.min(i, 8) * 22, easing: SAI, fill: 'backwards' };
      caixa.className = 'rola'; novo.textContent = c; velho.textContent = ehNumero(a[i]) ? a[i] : ''; velho.setAttribute('aria-hidden', 'true');
      novo.style.display = 'inline-block';
      caixa.append(novo, velho);
      animar(novo, [{ transform: `translateY(${sobe * 100}%)` }, { transform: 'none' }], op);
      animar(velho, [{ transform: 'none' }, { transform: `translateY(${-sobe * 100}%)` }], { ...op, fill: 'both' });
      return caixa;
    }).reverse());
    rolando.set(el, depois);
    setTimeout(() => { if (rolando.get(el) === depois) { rolando.delete(el); el.textContent = depois; } }, 700);
  }

  // ---------- outros ----------
  // Folhear o calendário: a grade vem do lado para onde se foi.
  const folhear = (el, sentido) => animar(el, [{ opacity: 0, transform: `translateX(${sentido * 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 180 });
  const piscar = (el) => animar(el, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 220, easing: 'ease-in-out' });
  const negar = (el) => animar(el, [0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300, easing: 'ease-out' });
  // Troca de tema: espera as letras e a imagem (no máximo 0,7 s) e abre o tema novo em círculo, a partir do botão tocado.
  // Tocou em outro enquanto o primeiro chegava? Vale o último toque. Devolve se a troca aconteceu.
  let pedido = 0;
  async function revelar(origem, mudar, preparar) {
    const vez = ++pedido;
    if (!document.startViewTransition || !ligado()) { mudar(); return true; }
    const r = origem.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    await Promise.race([Promise.allSettled(preparar()), new Promise((ok) => { setTimeout(ok, 700); })]);
    if (vez !== pedido) return false;
    const raio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const t = document.startViewTransition(mudar);
    // Enquanto o círculo se abre, o navegador entrega o toque à página, e não ao botão: a abertura termina na hora e o toque vai para o que está embaixo.
    const repassar = (ev) => {
      if (ev.target !== document.documentElement) return;
      t.skipTransition();
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY);
      if (alvo && alvo !== document.documentElement) alvo.click();
    };
    document.addEventListener('click', repassar);
    t.finished.catch(() => {}).then(() => setTimeout(() => document.removeEventListener('click', repassar), 400)); // quem encostou o dedo no fim da abertura solta depois dela
    t.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
      { duration: 560, easing: 'cubic-bezier(.45, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    await t.updateCallbackDone;
    return true;
  }
  return { ligado, animar, entrar, trocarTexto, marcarNav, fotografar, transformar, folhear, piscar, negar, revelar };
})();
