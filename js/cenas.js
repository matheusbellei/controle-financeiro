// Cenas vivas: dá movimento ao desenho do topo (Mês e entrada). São as da agenda-estudos: para mudar uma, mude lá e copie.
// Em pixel, um canvas por cima do desenho parado mostra uma tira de quadros, um embaixo do outro, 8 por segundo
// (temas/<tema>-<cor>-<topo|larga>-<dia|noite>.webp). Os 24 primeiros são a volta contínua; os outros, o acontecimento:
// o dragão cospe fogo, o cavaleiro sai do portão, o livro voa.
// Nos temas em vetor quem move é o CSS (css/movimento.css); daqui saem a classe .acontece e a onda que vira os azulejos.
// Só anda com a cena à vista e o app em uso. Uso: Cena.ligar(elemento), Cena.chegar(), Cena.reagir().
const Cena = (() => {
  const QUADRO_MS = 125, VOLTA = 24, ALT = 74; // altura da cena, em pontos do desenho (cada um vale 2 px na tela)
  const html = document.documentElement;
  let viva = null;
  const podeAndar = (v) => viva === v && v.aVista && !document.hidden && !('descanso' in html.dataset);
  const inicio = (v) => (v.tema === 'reino' ? 31 : VOLTA); // abre no acontecimento; o dragão, já na pose do desenho parado

  // Em janela mais larga que o panorama, ele se repete no Castelo e entra espelhado nos outros dois, como no desenho parado (css/temas.css).
  function pintar(v) {
    for (let k = Math.floor(v.de / v.L); k * v.L - v.de < v.canvas.width; k++) {
      const lado = k % 2 && v.tema !== 'castelo' ? -1 : 1;
      v.pincel.setTransform(lado, 0, 0, 1, (k + (lado < 0)) * v.L - v.de, 0);
      v.pincel.drawImage(v.tira, 0, v.q * ALT, v.L, ALT, 0, 0, v.L, ALT);
    }
  }
  function andar(v) {
    clearTimeout(v.relogio); v.relogio = 0;
    const sim = podeAndar(v);
    v.arte.classList.toggle('viva', sim);
    if (!sim) return;
    if (v.tira) {
      v.q++;
      if (v.q === v.total) v.q = v.total % VOLTA; // fim do acontecimento: a cena segue do mesmo ponto da volta
      else if (v.q === VOLTA && v.voltas--) v.q = 0;
      if (v.q === VOLTA) v.voltas = 1 + Math.floor(Math.random() * 3);
      pintar(v);
      v.relogio = setTimeout(andar, QUADRO_MS, v);
    } else if (!EM_PIXEL.includes(v.tema)) v.relogio = setTimeout(() => { acontecer(v); andar(v); }, 8000 + Math.random() * 5000); // em vetor, um acontecimento de tempos em tempos
  }
  function acontecer(v) {
    if (!podeAndar(v)) return;
    // No meio da volta, entra no mesmo ponto da batida das asas e das bandeiras, que se repete a cada 8 quadros.
    if (v.tira) { if (v.q < VOLTA) v.q = VOLTA + (v.tema === 'biblioteca' ? 0 : v.q % 8); return; }
    if (EM_PIXEL.includes(v.tema) || v.arte.classList.contains('acontece')) return;
    v.arte.classList.add('acontece');
    let onda = null;
    if (v.tema === 'azulejo') {
      onda = document.createElement('div'); onda.className = 'onda';
      onda.innerHTML = azulejosSoltos(v.desenho, v.arte.clientWidth, v.arte.clientHeight);
      v.arte.append(onda);
    }
    setTimeout(() => { if (viva === v) v.arte.classList.remove('acontece'); if (onda) onda.remove(); }, onda ? 5600 : 3200);
  }

  async function ligarPixel(v) {
    const estilo = getComputedStyle(v.arte), parada = /url\("?(.+?)\.png"?\)/.exec(estilo.backgroundImage);
    if (!parada) return;
    const tira = new Image();
    tira.src = `${parada[1]}-${v.escuro ? 'noite' : 'dia'}.webp`;
    try { await tira.decode(); } catch (e) { return; } // sem a tira, fica o desenho parado
    if (viva !== v) return; // trocou de tema ou de tela enquanto ela chegava
    Object.assign(v, { tira, L: tira.naturalWidth, total: tira.naturalHeight / ALT, q: inicio(v), voltas: 1 });
    // O canvas cai exatamente em cima da imagem de fundo: mesma escala e mesmo recuo.
    const largura = v.arte.clientWidth, x = estilo.backgroundPositionX, recuo = x.endsWith('%') ? (largura - v.L * 2) * (parseFloat(x) / 100) : parseFloat(x);
    const de = -recuo / 2, inteiro = Math.floor(de);
    v.de = inteiro; v.largura = largura;
    v.canvas = document.createElement('canvas'); v.canvas.className = 'cena-viva';
    v.canvas.width = Math.ceil(largura / 2) + 1; v.canvas.height = ALT;
    v.canvas.style.width = `${v.canvas.width * 2}px`; v.canvas.style.left = `${(inteiro - de) * 2}px`;
    v.pincel = v.canvas.getContext('2d', { willReadFrequently: true }); // desenho pequeno: fica na memória comum, sem ocupar a placa de vídeo
    pintar(v);
    v.arte.append(v.canvas);
    andar(v);
  }
  const vigia = new IntersectionObserver((lista) => { for (const e of lista) if (viva && e.target === viva.arte) { viva.aVista = e.isIntersecting; if (!viva.relogio) andar(viva); } });

  function desligar() {
    if (!viva) return;
    const v = viva;
    viva = null;
    clearTimeout(v.relogio); vigia.unobserve(v.arte); v.arte.classList.remove('viva', 'acontece', 'entrando');
    v.arte.querySelectorAll('.cena-viva, .onda').forEach((x) => x.remove());
  }
  function ligar(arte) {
    desligar();
    const { visual: tema, tema: modo, desenho, mov } = html.dataset;
    if (!tema || mov !== 'tudo') return;
    viva = { arte, tema, desenho, escuro: modo === 'escuro', relogio: 0, aVista: true };
    vigia.observe(arte);
    if (EM_PIXEL.includes(tema)) ligarPixel(viva);
    acordar();
  }
  // A tela da cena acabou de abrir: o desenho nasce (.entrando) e começa pelo acontecimento.
  let chegada = 0;
  function chegar() {
    medir();
    const v = viva;
    if (!v) return;
    clearTimeout(chegada); // saiu e voltou depressa: a chegada de agora vai até o fim
    v.arte.classList.add('entrando');
    chegada = setTimeout(() => v.arte.classList.remove('entrando'), 1600);
    if (v.tira) v.q = inicio(v); else if (v.tema === 'azulejo') acontecer(v);
  }
  // Algo aconteceu no app (salvou um lançamento, mudou o mês): a cena responde.
  function reagir() { if (viva) acontecer(viva); }

  // Descanso: 1 minuto sem toque, tecla nem rolagem, e a cena e a linha de hoje param onde estão (a bateria agradece). Voltam no primeiro toque.
  let sono = 0;
  function acordar() {
    clearTimeout(sono);
    delete html.dataset.descanso;
    sono = setTimeout(() => { html.dataset.descanso = ''; if (viva) andar(viva); }, 60000);
    if (viva && !viva.relogio) andar(viva);
  }
  for (const ev of ['pointerdown', 'scroll', 'keydown', 'focus']) window.addEventListener(ev, acordar, { passive: true });
  document.addEventListener('visibilitychange', acordar);
  // O canvas tem a largura da arte. Mudou de tamanho, ou a tira chegou com a pessoa em outra tela (a arte escondida mede zero): refaz quando a arte aparece.
  function medir() { if (viva && viva.canvas && viva.arte.clientWidth && viva.arte.clientWidth !== viva.largura) ligar(viva.arte); }
  let medindo = 0;
  window.addEventListener('resize', () => { clearTimeout(medindo); medindo = setTimeout(medir, 200); });

  return { ligar, chegar, reagir };
})();
