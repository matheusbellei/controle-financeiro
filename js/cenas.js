// Cenas vivas: dá movimento ao desenho do topo (Mês e entrada).
// Nos temas em pixel não há imagem nova: cada peça é recortada da própria cena, que já vem na cor do tema, e redesenhada num canvas
// do mesmo tamanho, 9 vezes por segundo. Um ponto do canvas é um ponto do desenho (2 px na tela), e as coordenadas valem para todas as cores.
// Nos temas em vetor quem move é o CSS (css/movimento.css); aqui ficam só as peças de azulejo que giram e as pétalas que caem.
// Só anda com a cena à vista e o app em uso. Uso: Cena.ligar(elemento), Cena.reagir(), Cena.virarMes(sentido).
const Cena = (() => {
  const QUADRO_MS = 110, ALT = 74; // altura da cena, em pontos do desenho
  const DESCANSO_MS = 60000; // sem ninguém mexer, a cena para (e a bateria agradece)
  const acaso = (n) => Math.floor(Math.random() * n);
  const faixa = (v, a, b) => Math.min(b, Math.max(a, v));
  const tela = (l, a) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return c; };
  const pincel = (c) => c.getContext('2d', { willReadFrequently: true });

  // ---------- onde está cada coisa (x, y em pontos; "topo" é a cena do celular, "larga" o panorama) ----------
  const BANDEIRA = ['###...##.#', '##########', '#########.', '########..', '########..', '#########.', '##########', '##########', '....##....'];
  const SOPRO = ['111.11.1.11..1...', '1211.111122112111', '2.222222233223333', '.....33.3333.2111', '333.33333332.1...', '.3.333333.211....', '3.3.32222.1......', '..2221111........', '.2.2.1.1.........', '2.1..............', '2..11............'];
  // Silhueta do dragão: em cada linha, pares "começo,tamanho" a partir de x = 107, y = 8.
  const DRAGAO = '31,2|28,6|26,8|24,9|23,10|22,11|20,12|19,19|18,21|17,21,41,1|16,27|16,26|16,26|15,26|15,27|14,29|13,32|11,35|6,39|5,37,47,1,53,1|3,39,46,9|2,40,46,9|2,41,47,7|1,43,47,7|2,34,42,1,47,7|3,33,46,7|4,32,46,6|8,1,10,25,45,6|11,24,42,8|12,38|12,37|13,35|14,33|14,31|15,29|16,15,36,7|17,6,26,5|17,5,26,5|16,6,26,5|16,6,27,3|17,4';
  const a_cada = (de, ate, passo) => Array.from({ length: (ate - de) / passo + 1 }, (_, i) => de + i * passo);
  const LUGARES = {
    castelo: {
      topo: { bandeiras: [5, 25, 45, 65, 105, 125, 145], fogos: [[92, 57], [118, 55], [149, 55], [176, 55]], nuvem: [110, 6] },
      larga: { bandeiras: [4, 24, 44, 90, 110, 130, 150, 170, 214, 234, 254, 274, 320, 340, 360, 380, 400, 454, 474, 525, 545, 565, 585, 605, 644, 664, 684, 704, 724, 760, 780, 800, 820, 874, 894, 914],
        fogos: [15, 49, 101, 135, 169, 225, 259, 331, 365, 399, 459, 492, 536, 570, 604, 655, 689, 723, 771, 805, 839, 885, 919].map((x) => [x, 55]), nuvem: [54, 15] },
    },
    reino: {
      topo: { fogos: a_cada(89, 185, 12).map((x) => [x, 57]), dragao: 0, nuvem: [96, 4] },
      larga: { fogos: a_cada(19, 939, 40).map((x) => [x, 57]), dragao: 530, nuvem: [690, 10] },
    },
    biblioteca: {
      topo: { velas: [[69, 30], [102, 30], [138, 30], [85, 56]], orbe: [161, 60], olhos: [176, 182] },
      larga: { velas: [25, 49, 102, 126, 235, 281, 378, 424, 555, 601, 698, 744, 850, 871, 918, 939].map((x) => [x, 30]), orbe: [701, 60], olhos: [742, 748] },
    },
  };

  // ---------- a cena em pixel ----------
  function montarPixel(imagem, tema, larga, escuro) {
    const L = imagem.naturalWidth, lugar = LUGARES[tema][larga ? 'larga' : 'topo'];
    const chao = tela(L, ALT), cx = pincel(chao);
    cx.drawImage(imagem, 0, escuro ? -ALT : 0);
    const dados = cx.getImageData(0, 0, L, ALT), px = dados.data, original = px.slice();
    const em = (x, y) => (y * L + x) * 4;
    const cor = (x, y) => { const i = em(x, y); return [original[i], original[i + 1], original[i + 2]]; };
    const rgb = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
    const longe = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    const claro = (c) => c[0] + c[1] + c[2];
    const quadro = tela(L, ALT), q = pincel(quadro);
    const pecas = [];

    // O que se move sai do chão. Cada ponto retirado recebe o fundo mais próximo: da mesma linha (de 4 em 4 pontos,
    // o passo do quadriculado do céu), só da esquerda, ou o de baixo.
    const retirados = new Map(); // índice -> de onde vem o fundo: 'lado' | 'esquerda' | 'baixo'
    const retirar = (x, y, fundo) => { if (x >= 0 && x < L && y >= 0 && y < ALT) retirados.set(y * L + x, fundo); };
    const fogoParado = new Set(); // o sopro do dragão continua no chão, mas não serve de fundo para ninguém
    const livre = (x, y) => x >= 0 && x < L && y >= 0 && y < ALT && !retirados.has(y * L + x) && !fogoParado.has(y * L + x);
    function tapar() {
      for (const [i, fundo] of retirados) {
        const x = i % L, y = (i - x) / L;
        let de = null;
        if (fundo === 'baixo') { for (let k = 1; k < 12 && !de; k++) if (livre(x, y + k)) de = [x, y + k]; }
        for (let k = 4; k < 120 && !de; k += 4) {
          if (livre(x - k, y)) de = [x - k, y];
          else if (fundo === 'lado' && livre(x + k, y)) de = [x + k, y];
        }
        if (de) { const a = i * 4, b = em(...de); for (let k = 0; k < 3; k++) px[a + k] = original[b + k]; }
      }
      cx.putImageData(dados, 0, 0);
    }
    // Recorte de uma peça: só os pontos pedidos, o resto transparente. `escurecer` faz a versão na sombra.
    function recortar(x0, y0, l, a, tem, escurecer = 1) {
      const c = tela(l, a), p = pincel(c), d = p.createImageData(l, a);
      for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) {
        if (!tem(x, y) || x0 + x < 0 || x0 + x >= L) continue;
        const i = (y * l + x) * 4, k = cor(x0 + x, y0 + y);
        for (let j = 0; j < 3; j++) d.data[i + j] = k[j] * escurecer;
        d.data[i + 3] = 255;
      }
      p.putImageData(d, 0, 0);
      return c;
    }

    // Bandeiras: cada coluna sobe e desce um pouco depois da anterior, e a dobra que desce fica na sombra.
    if (lugar.bandeiras) {
      const tem = (x, y) => (BANDEIRA[y] || '')[x] === '#';
      const x1 = lugar.bandeiras[0], pano = recortar(x1, 28, 10, 9, tem), sombra = recortar(x1, 28, 10, 9, tem, 0.82);
      for (const x0 of lugar.bandeiras) for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) if (tem(x, y)) retirar(x0 + x, 28 + y, 'lado');
      pecas.push((t, f) => {
        lugar.bandeiras.forEach((x0, i) => {
          for (let c = 0; c < 10; c++) {
            const fase = t * (0.55 + f * 0.5) - c * 0.62 + i * 1.7, alto = (c / 9) * (1.25 + f * 1.6);
            q.drawImage(Math.cos(fase) > 0.25 ? sombra : pano, c, 0, 1, 9, x0 + c, 28 + Math.round(alto * Math.sin(fase)), 1, 9);
          }
        });
      });
    }

    // Dragão: a asa bate presa no ombro (quanto mais longe dele, mais desce) e o corpo sobe quando ela desce.
    let sopro = null;
    if (lugar.dragao !== undefined) {
      const X0 = 107 + lugar.dragao, Y0 = 8, linhas = DRAGAO.split('|').map((l) => l.split(',').map(Number));
      const tem = (x, y) => { const l = linhas[y] || []; for (let k = 0; k < l.length; k += 2) if (x >= l[k] && x < l[k] + l[k + 1]) return true; return false; };
      // Da linha 16 para baixo, a asa começa na coluna do ombro: antes dela é pescoço, e depois da 45 é rabo.
      const OMBRO = [15, 14, 14, 13, 15, 15, 15, 16, 16, 17, 17];
      const daAsa = (x, y) => tem(x, y) && y <= 26 && x <= 45 && x >= (y < 16 ? 0 : OMBRO[y - 16]);
      const corpo = recortar(X0, Y0, 56, 41, (x, y) => tem(x, y) && !daAsa(x, y)), asa = recortar(X0, Y0, 56, 41, daAsa);
      for (let y = 0; y < 41; y++) for (let x = 0; x < 56; x++) if (tem(x, y)) retirar(X0 + x, Y0 + y, y <= 22 && x > 12 ? 'esquerda' : 'baixo');
      SOPRO.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') fogoParado.add((29 + y) * L + 91 + lugar.dragao + x); });
      const BATIDA = [0, 1, 3, 5, 6, 6, 5, 4, 3, 2, 1, 0], VOO = [0, 0, -1, -1, -2, -2, -2, -1, -1, 0, 0, 0];
      let passo = 0;
      const desenhar = (t, f) => {
        passo = (passo + (f > 0.25 ? 2 : 1)) % BATIDA.length;
        const sobe = VOO[passo], desce = BATIDA[passo];
        q.drawImage(corpo, X0, Y0 + sobe);
        for (let c = 13; c < 46; c++) q.drawImage(asa, c, 0, 1, 41, X0 + c, Y0 + sobe + Math.round(desce * faixa((c - 16) / 27, 0, 1)), 1, 41);
        sopro(f, sobe);
      };
      // Sopro: as cores do fogo correm da boca para fora, com faíscas; ao reagir, o dragão ruge e o fogo cresce.
      const fogo = [[240, 120, 42], [240, 205, 125], [252, 246, 220]];
      sopro = (f, sobe) => {
        const bx = 91 + lugar.dragao, by = 29;
        SOPRO.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== '.') {
          q.fillStyle = rgb(fogo[faixa(Number(l[x]) - 1 + [-1, 0, 0, 1][acaso(4)], 0, 2)]);
          q.fillRect(bx + x, by + y + (x > 12 ? sobe : 0), 1, 1);
        } });
        const n = 5 + Math.round(f * 110);
        for (let k = 0; k < n; k++) {
          const d = Math.random() ** 0.7 * (20 + f * 26), abre = 1 + d * 0.27, lado = Math.random() * 2 - 1;
          q.fillStyle = rgb(fogo[Math.abs(lado) < 0.3 ? 2 : Math.abs(lado) < 0.65 ? 1 : 0], f > 0.1 ? 1 : 0.85);
          q.fillRect(Math.round(bx + 16 - d), Math.round(by + 2 + sobe + d * 0.2 + lado * abre), f > 0.3 && d > 12 ? 2 : 1, 1);
        }
      };
      pecas.push(desenhar);
    }

    // Nuvens (de dia): andam devagar por trás das torres; os pássaros também passam por lá, de vez em quando.
    let ceu = null;
    if (lugar.nuvem && !escuro) {
      const branco = cor(...lugar.nuvem), achadas = [], visto = new Set();
      for (let y = 0; y < 24; y++) for (let x = 0; x < L; x++) {
        if (visto.has(y * L + x) || longe(cor(x, y), branco) > 10) continue;
        const pilha = [[x, y]], pontos = [];
        visto.add(y * L + x);
        while (pilha.length) {
          const [a, b] = pilha.pop(); pontos.push([a, b]);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const u = a + dx, v = b + dy;
            if (u < 0 || v < 0 || u >= L || v >= 24 || visto.has(v * L + u) || longe(cor(u, v), branco) > 10) continue;
            visto.add(v * L + u); pilha.push([u, v]);
          }
        }
        if (pontos.length > 20) achadas.push(pontos);
      }
      const nuvens = achadas.map((pontos, i) => {
        const xs = pontos.map((p) => p[0]), ys = pontos.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
        const tem = new Set(pontos.map(([a, b]) => `${a - x0},${b - y0}`));
        pontos.forEach(([a, b]) => retirar(a, b, 'lado'));
        return { x: x0, y: y0, l: Math.max(...xs) - x0 + 1, v: [0.05, 0.085, 0.065][i % 3], c: recortar(x0, y0, Math.max(...xs) - x0 + 1, Math.max(...ys) - y0 + 1, (a, b) => tem.has(`${a},${b}`)) };
      });
      const camada = tela(L, 34), p = pincel(camada), penas = rgb(tema === 'castelo' ? [92, 84, 110] : [70, 78, 112], 0.85);
      let bando = null, espera = 90 + acaso(160);
      pecas.unshift((t, f) => {
        p.globalCompositeOperation = 'source-over'; p.clearRect(0, 0, L, 34);
        for (const n of nuvens) p.drawImage(n.c, Math.round((n.x + t * n.v + n.l) % (L + n.l)) - n.l, n.y);
        if (f > 0.9 && !bando) espera = 0; // o susto faz o bando levantar voo
        if (!bando && espera-- <= 0) bando = { x: -14, y: 12 + acaso(8), n: 3 + acaso(3) };
        if (bando) {
          bando.x += 1.1; p.fillStyle = penas;
          for (let i = 0; i < bando.n; i++) {
            const x = Math.round(bando.x - Math.abs(i - 1) * 5 - i * 2), y = Math.round(bando.y + (i % 3) * 3 + Math.sin(t * 0.3 + i)), abertas = (t + i) % 4 < 2;
            for (const [a, b] of abertas ? [[0, 0], [1, 1], [2, 0]] : [[0, 1], [1, 0], [2, 1]]) p.fillRect(x + a, y + b, 1, 1);
          }
          if (bando.x > L + 30) { bando = null; espera = 180 + acaso(260); }
        }
        p.globalCompositeOperation = 'destination-in'; p.drawImage(ceu, 0, 0);
        q.drawImage(camada, 0, 0);
      });
    }

    // Estrelas (de noite): cada uma pisca no próprio ritmo; às vezes cai uma.
    if (escuro && tema !== 'biblioteca') {
      const estrelas = [];
      for (let y = 1; y < 44; y++) for (let x = 1; x < L - 1; x++) {
        const c = cor(x, y), lados = [cor(x - 1, y), cor(x + 1, y), cor(x, y - 1), cor(x, y + 1)];
        if (claro(c) > 420 && lados.every((v) => claro(c) - claro(v) > 230)) estrelas.push({ x, y, cobre: lados[0], v: 0.1 + Math.random() * 0.22, f: Math.random() * 6 });
      }
      let cadente = null, espera = 110 + acaso(180);
      pecas.unshift((t, f) => {
        for (const e of estrelas) {
          const b = 0.5 + 0.5 * Math.sin(t * e.v + e.f);
          if (b < 0.45) { q.fillStyle = rgb(e.cobre, b < 0.2 ? 0.85 : 0.45); q.fillRect(e.x, e.y, 1, 1); }
        }
        if (f > 0.9 && !cadente) espera = 0;
        if (!cadente && espera-- <= 0) cadente = { x: 30 + acaso(L - 60), y: 2 + acaso(6), n: 0 };
        if (cadente) {
          for (let i = 0; i < 7; i++) {
            const x = cadente.x + cadente.n * 3 - i, y = cadente.y + Math.round((cadente.n * 3 - i) * 0.45);
            if (x < L && y < 34 && claro(cor(faixa(x, 0, L - 1), faixa(y, 0, ALT - 1))) < 200) { q.fillStyle = `rgba(255, 255, 255, ${0.9 - i * 0.13})`; q.fillRect(x, y, 1, 1); }
          }
          if (++cadente.n > 9) { cadente = null; espera = 170 + acaso(260); }
        }
      });
    }

    // Tochas e fogueiras: o miolo troca de cor e a ponta sobe e dança. De noite, a luz em volta acompanha.
    const brilho = (raio, c, forca) => {
      const g = tela(raio * 2, raio * 2), p = pincel(g), r = p.createRadialGradient(raio, raio, 1, raio, raio, raio);
      r.addColorStop(0, rgb(c, forca)); r.addColorStop(1, rgb(c, 0)); p.fillStyle = r; p.fillRect(0, 0, raio * 2, raio * 2);
      return g;
    };
    const iluminar = (g, x, y, a) => { q.globalCompositeOperation = 'lighter'; q.globalAlpha = faixa(a, 0, 1); q.drawImage(g, Math.round(x - g.width / 2), Math.round(y - g.height / 2)); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; };
    if (lugar.fogos) {
      const fogueira = tema === 'reino', ALTURA = fogueira ? 5 : 4;
      const chamas = lugar.fogos.map(([x0, y0], i) => {
        const pontos = [];
        for (let y = 0; y < ALTURA + 1; y++) for (let x = 0; x < 4; x++) {
          const c = cor(faixa(x0 + x, 0, L - 1), y0 + y);
          if (c[0] - c[2] > 45 && c[0] > 145) pontos.push([x0 + x, y0 + y, claro(c)]);
        }
        const alto = Math.min(...pontos.map((p) => p[1]), y0 + 1), ponta = pontos.find((p) => p[1] === alto) || [x0 + 1, alto];
        return { pontos, x: ponta[0], y: alto, cx: x0 + 2, cy: y0 + 3, f: i * 2.3 };
      });
      const halo = escuro ? brilho(fogueira ? 11 : 15, [255, 176, 92], 0.34) : null;
      const quente = fogueira ? [[240, 122, 44], [240, 196, 112], [255, 240, 196]] : [[214, 140, 74], [251, 217, 141], [255, 242, 200]];
      pecas.push((t, f) => {
        for (const c of chamas) {
          const r = Math.sin(t * 0.9 + c.f) + Math.sin(t * 2.3 + c.f * 3); // sobe e desce sem repetir à vista
          if (halo) iluminar(halo, c.cx, c.cy, 0.28 + r * 0.13 + f * 0.5);
          for (const [x, y, l] of c.pontos) if ((x * 7 + y * 3 + t + Math.round(c.f)) % 5 < 2) { q.fillStyle = rgb(quente[l > 520 ? 2 : 1]); q.fillRect(x, y, 1, 1); }
          const sobe = Math.round(faixa(1 + r * 0.9 + f * 3, 0, 5));
          const pende = Math.sign(Math.round(r));
          for (let k = 1; k <= sobe; k++) {
            q.fillStyle = rgb(quente[k === sobe ? 0 : 1], k === sobe ? 0.8 : 1);
            q.fillRect(c.x + (k > 1 || r < -0.6 ? pende : 0) - (pende > 0 ? 1 : 0), c.y - k, k <= sobe / 2 ? 2 : 1, 1);
          }
        }
      });
    }

    // Biblioteca: velas que tremem, a orbe que pulsa e solta pó mágico, e a coruja que pisca e vira a cabeça.
    if (tema === 'biblioteca') {
      const [ox, oy] = lugar.orbe, claroOrbe = cor(ox, oy).map((v) => Math.min(255, v + 70)), luz = brilho(17, claroOrbe, 0.5), vela = brilho(13, [255, 206, 130], 0.3);
      const po = Array.from({ length: 7 }, () => ({ v: 0 }));
      const nascer = (p, f) => Object.assign(p, { x: ox - 5 + acaso(11), y: oy - 3, v: 0.25 + Math.random() * 0.35, f: Math.random() * 6, vida: 16 + acaso(18), idade: 0, longe: f });
      // Olhos da coruja: cada um é um quadrado de 3 por 3, com a pupila no meio.
      const e1 = lugar.olhos[0], pena = cor(e1 + 2, 52), palpebra = cor(e1 - 1, 53), iris = cor(e1, 49), pupila = cor(e1 + 1, 50);
      const olhos = (y, a, c, dx = 0, l = 3) => { q.fillStyle = rgb(c); for (const x of lugar.olhos) q.fillRect(x + dx, y, l, a); };
      let olhar = 0, mudar = 60 + acaso(60);
      let piscar = 30 + acaso(40);
      pecas.push((t, f) => {
        iluminar(luz, ox, oy, 0.35 + 0.28 * Math.sin(t * 0.22) + f * 0.9);
        lugar.velas.forEach(([x, y], i) => {
          const r = Math.sin(t * 0.8 + i * 2) + Math.sin(t * 2.1 + i * 5);
          if (escuro) iluminar(vela, x, y, 0.4 + r * 0.2 + f * 0.4);
          q.fillStyle = 'rgba(255, 240, 200, .95)';
          if (r > 0.3 || f > 0.2) q.fillRect(x, y - 1, 1, 1);
          if (r > 1.3 || f > 0.5) q.fillRect(x + (i % 2 ? 1 : -1), y - 2, 1, 1);
        });
        for (const p of po) {
          if (p.v === 0 || p.idade > p.vida) { if (Math.random() < 0.04 + f * 0.6) nascer(p, f); else { p.v = 0; continue; } }
          p.idade++; p.y -= p.v * (1 + p.longe);
          const x = Math.round(p.x + Math.sin(p.idade * 0.25 + p.f) * (2 + p.longe * 6)), y = Math.round(p.y), a = Math.sin((Math.PI * p.idade) / p.vida);
          q.fillStyle = rgb(claroOrbe, a);
          q.fillRect(x, y, 1, 1);
          if (p.idade % 9 < 3 && a > 0.5) { q.fillStyle = rgb(claroOrbe, a * 0.5); q.fillRect(x - 1, y, 3, 1); q.fillRect(x, y - 1, 1, 3); }
        }
        if (--mudar <= 0) { olhar = olhar ? 0 : acaso(3) - 1; mudar = olhar ? 14 + acaso(14) : 60 + acaso(90); } // olha para o lado e volta
        const para = f > 0.1 ? -1 : olhar; // ao reagir, olha para o saldo
        if (para) { olhos(50, 1, iris, 1, 1); olhos(50, 1, pupila, 1 + para, 1); }
        if (--piscar < 2 || (f > 0.45 && f < 0.6)) { olhos(49, 3, pena); olhos(51, 1, palpebra); }
        if (piscar <= 0) piscar = Math.random() < 0.25 ? 4 : 32 + acaso(48); // às vezes pisca duas vezes
      });
    }

    tapar();
    // Céu: o que se alcança a partir do alto sem cruzar um contorno. As nuvens e os pássaros só aparecem ali.
    if (lugar.nuvem && !escuro) {
      ceu = tela(L, 34);
      const p = pincel(ceu), d = p.createImageData(L, 34), pilha = [], visto = new Uint8Array(L * 34);
      const agora = (x, y) => { const i = em(x, y); return [px[i], px[i + 1], px[i + 2]]; };
      for (let x = 0; x < L; x++) if (claro(agora(x, 0)) > 330) { visto[x] = 1; pilha.push([x, 0]); }
      while (pilha.length) {
        const [x, y] = pilha.pop(), c = agora(x, y); d.data[(y * L + x) * 4 + 3] = 255;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const u = x + dx, v = y + dy;
          if (u < 0 || v < 0 || u >= L || v >= 34 || visto[v * L + u] || longe(agora(u, v), c) > 74) continue;
          visto[v * L + u] = 1; pilha.push([u, v]);
        }
      }
      p.putImageData(d, 0, 0);
    }
    return { L, quadro, desenhar(t, f) { q.drawImage(chao, 0, 0); for (const p of pecas) p(t, f); } };
  }

  // ---------- as cenas em vetor ----------
  const SVG = (dentro, caixa) => `<svg viewBox="${caixa}" aria-hidden="true">${dentro}</svg>`;
  // Azulejos: a peça gira no lugar e termina igual a como começou. Na Escama e no Ladrilho, que mudariam de desenho, ela brilha e volta.
  function virarPeca(v, i, j, espera = 0) {
    const caixa = document.createElement('div');
    caixa.className = 'peca'; caixa.style.left = `${i * MODULO}px`; caixa.style.top = `${j * MODULO}px`;
    caixa.innerHTML = SVG(pecaDeAzulejo(v.desenho, i, j), '0 0 48 48');
    v.arte.append(caixa);
    const gira = v.desenho === 'petala' || v.desenho === 'estrela';
    caixa.firstChild.animate(gira ? [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(45deg) scale(.8)' }, { transform: 'rotate(90deg) scale(1)' }]
      : [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.84)', filter: 'brightness(1.35)' }, { transform: 'scale(1)', filter: 'brightness(1)' }],
    { duration: 620, delay: espera, easing: 'cubic-bezier(.77, 0, .175, 1)', fill: 'backwards' }).finished.then(() => caixa.remove(), () => caixa.remove());
  }
  // Onde termina a placa do saldo, medido na arte: nada acontece escondido atrás dela, e nenhuma pétala passa por ali.
  const fimDaPlaca = (v) => { const p = v.arte.parentElement.querySelector('.heroi-placa'); return p ? p.offsetLeft + p.offsetWidth : 0; };
  function onda(v, sentido = 1) {
    const de = Math.floor(fimDaPlaca(v) / MODULO), ate = Math.ceil(v.arte.clientWidth / MODULO), passo = faixa(700 / (ate - de), 30, 85);
    if (v.arte.querySelector('.peca')) return; // a onda anterior ainda está passando
    for (let i = de; i < ate; i++) for (let j = 0; j < 2; j++) virarPeca(v, i, j, ((sentido > 0 ? i - de : ate - 1 - i) + j) * passo);
  }
  // Sumi-ê: pétalas que se soltam do galho. `vento` empurra para um lado, mas nenhuma passa por trás do saldo.
  function soltarPetalas(v, quantas, vento = -1) {
    const l = v.arte.clientWidth, galho = l > 700 ? l - 180 : Math.max(224, l - 166);
    const parede = fimDaPlaca(v) + 8;
    for (let k = 0; k < quantas; k++) {
      const p = document.createElement('i'), x = galho + acaso(Math.max(50, l - galho - 30)), y = 30 + acaso(50), ida = Math.max(parede - x, vento * (40 + acaso(110))), giro = 200 + acaso(260);
      p.className = 'petala-solta';
      v.arte.append(p);
      p.animate([
        { transform: `translate(${x}px, ${y}px) rotate(0) scale(.5)`, opacity: 0 },
        { transform: `translate(${x + ida * 0.2}px, ${y + 12}px) rotate(${giro * 0.2}deg) scale(1)`, opacity: 0.95, offset: 0.15 },
        { transform: `translate(${x + ida * 0.65}px, ${y + 50}px) rotate(${giro * 0.7}deg) scale(1)`, opacity: 0.9, offset: 0.7 },
        { transform: `translate(${x + ida}px, ${y + 92}px) rotate(${giro}deg) scale(.9)`, opacity: 0 }],
      { duration: 2600 + acaso(1600), delay: k * 90, easing: 'cubic-bezier(.4, .1, .6, .9)', fill: 'both' }).finished.then(() => p.remove(), () => p.remove());
    }
  }
  // Formas: um vento passa pelas folhas, da base para a ponta.
  function agitarFolhas(v) {
    v.arte.querySelectorAll('.folha').forEach((f, i) => f.animate([{ rotate: '0deg' }, { rotate: '-13deg' }, { rotate: '9deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 900, delay: i * 45, easing: 'ease-in-out' }));
  }
  function mexerSol(v, quadros, opcoes) { v.arte.querySelectorAll('.sol').forEach((s) => s.animate(quadros, opcoes)); }

  // ---------- o que liga e desliga ----------
  let viva = null, ultimoToque = 0;
  const podeAndar = (v) => viva === v && v.aVista && !document.hidden && performance.now() - ultimoToque < DESCANSO_MS;
  function pintar(v) {
    const { L, quadro } = v.cena, c = v.pincel;
    for (let x = -v.de; x < v.canvas.width; x += L) c.drawImage(quadro, x, 0);
  }
  function andar(v) {
    clearTimeout(v.relogio); v.relogio = 0;
    const sim = podeAndar(v);
    v.arte.classList.toggle('viva', sim);
    if (!sim) return;
    v.t++;
    v.forca = v.forca < 0.03 ? 0 : v.forca * 0.93;
    if (v.cena) { v.cena.desenhar(v.t, v.forca); pintar(v); }
    else if (v.tema === 'azulejo') { if (v.t % 22 === 0) { const de = Math.floor(fimDaPlaca(v) / MODULO); virarPeca(v, de + acaso(Math.ceil(v.arte.clientWidth / MODULO) - de), acaso(2)); } }
    else if (v.tema === 'sumi') { if (v.t % 34 === 5) soltarPetalas(v, 1); }
    else if (v.t > 1) return; // Formas: só o CSS
    v.relogio = setTimeout(andar, QUADRO_MS, v);
  }
  async function ligarPixel(v) {
    const estilo = getComputedStyle(v.arte), url = /url\("?(.+?)"?\)/.exec(estilo.backgroundImage);
    if (!url) return;
    const imagem = new Image();
    imagem.src = url[1];
    try { await imagem.decode(); } catch (e) { return; } // sem a imagem, fica o desenho parado
    if (viva !== v) return; // trocou de tema ou de tela enquanto ela chegava
    v.cena = montarPixel(imagem, v.tema, imagem.naturalWidth > 200, v.escuro);
    // O canvas cai exatamente em cima da imagem de fundo: mesma escala e mesmo recuo.
    const largura = v.arte.clientWidth, x = estilo.backgroundPositionX, recuo = x.endsWith('%') ? (largura - v.cena.L * 2) * (parseFloat(x) / 100) : parseFloat(x);
    const de = -recuo / 2, inteiro = Math.floor(de);
    v.de = ((inteiro % v.cena.L) + v.cena.L) % v.cena.L;
    v.canvas = tela(Math.ceil(largura / 2) + 1, ALT); v.pincel = v.canvas.getContext('2d');
    v.canvas.className = 'cena-viva';
    v.canvas.style.width = `${v.canvas.width * 2}px`; v.canvas.style.left = `${(inteiro - de) * 2}px`;
    v.cena.desenhar(0, 0); pintar(v);
    v.arte.append(v.canvas);
    andar(v);
  }
  const vigia = new IntersectionObserver((lista) => { for (const e of lista) if (viva && e.target === viva.arte) { viva.aVista = e.isIntersecting; if (!viva.relogio) andar(viva); } });

  function desligar() {
    if (!viva) return;
    const v = viva;
    viva = null;
    clearTimeout(v.relogio); vigia.unobserve(v.arte); v.arte.classList.remove('viva');
    v.arte.querySelectorAll('.cena-viva, .peca, .petala-solta').forEach((x) => x.remove());
  }
  function ligar(arte) {
    desligar();
    const { visual: tema, tema: modo, desenho, mov } = document.documentElement.dataset;
    if (!tema || mov !== 'tudo') return;
    viva = { arte, tema, desenho, escuro: modo === 'escuro', t: 0, forca: 0, relogio: 0, aVista: true };
    ultimoToque = performance.now();
    vigia.observe(arte);
    if (['castelo', 'reino', 'biblioteca'].includes(tema)) ligarPixel(viva); else andar(viva);
  }
  // Algo aconteceu no app (salvou um lançamento, por exemplo): a cena responde por um instante.
  function reagir() {
    const v = viva;
    if (!v || !podeAndar(v)) return;
    v.forca = 1;
    if (v.tema === 'azulejo') onda(v);
    else if (v.tema === 'sumi') soltarPetalas(v, 7);
    else if (v.tema === 'formas') { agitarFolhas(v); mexerSol(v, [{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 700, easing: 'cubic-bezier(.34, 1.4, .64, 1)' }); }
  }
  // Mudou o mês: o vento sopra para o lado de onde o mês novo chega.
  function virarMes(sentido) {
    const v = viva;
    if (!v || !podeAndar(v)) return;
    v.forca = Math.max(v.forca, 0.55);
    if (v.tema === 'azulejo') onda(v, -sentido);
    else if (v.tema === 'sumi') soltarPetalas(v, 4, -sentido);
    else if (v.tema === 'formas') mexerSol(v, [{ translate: '0 0' }, { translate: '0 84px', offset: 0.42 }, { translate: '0 84px', offset: 0.5 }, { translate: '0 0' }], { duration: 820, easing: 'cubic-bezier(.45, 0, .2, 1)' });
  }

  const acordar = () => { ultimoToque = performance.now(); if (viva && !viva.relogio) andar(viva); };
  for (const ev of ['pointerdown', 'scroll', 'keydown', 'focus']) window.addEventListener(ev, acordar, { passive: true });
  document.addEventListener('visibilitychange', acordar);
  let medindo = 0;
  window.addEventListener('resize', () => { clearTimeout(medindo); medindo = setTimeout(() => { if (viva && viva.canvas) ligar(viva.arte); }, 200); });

  return { ligar, reagir, virarMes };
})();
