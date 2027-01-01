import json
from harness import UITest

TEMAS = {'azulejo': 'petroleo', 'castelo': 'ametista', 'reino': 'aurora', 'biblioteca': 'safira', 'formas': 'terra', 'sumi': 'sumi'}


class Aparencia(UITest):
    def escolhido(self, tema, cor='', desenho='', modo='claro'):
        # Abre o app com um tema já escolhido neste aparelho.
        v = json.dumps({'tema': tema, 'cor': cor or TEMAS[tema], 'desenho': desenho or ('petala' if tema == 'azulejo' else '')})
        self.page.add_init_script(f"if (!sessionStorage.getItem('visto')) {{ sessionStorage.setItem('visto', '1'); localStorage.setItem('tema', '{modo}'); localStorage.setItem('financas-visual', {json.dumps(v)}); }}")

    def html(self, nome): return self.page.get_attribute('html', f'data-{nome}')

    def ligado(self, sel): return self.page.eval_on_selector(sel, 'e => e.parentElement.id')

    def test_sem_escolha_e_o_cafe_de_sempre(self):
        self.login()
        for a in ['visual', 'cor', 'desenho']: self.assertIsNone(self.html(a))
        self.assertTrue(self.page.is_hidden('#heroi'))
        self.assertEqual(self.ligado('#olho'), 'cabecalho')
        self.assertIn('Saldo atual', self.page.inner_text('#tela-mes'))
        self.go('config')
        self.assertEqual(self.page.locator('#aj-temas button').count(), 7)
        self.assertEqual(self.page.get_attribute('#aj-temas [data-opcao="cafe"]', 'aria-pressed'), 'true')
        self.assertTrue(self.page.is_hidden('#aj-campo-cor'))

    def test_escolher_tema_e_cor_fica_lembrado_so_neste_app(self):
        self.login()
        self.page.evaluate("localStorage.setItem('agenda-visual', 'da agenda')")
        self.go('config')
        p = self.page
        p.click('#aj-temas [data-opcao="castelo"]')
        p.wait_for_selector('html[data-visual="castelo"]', state='attached')
        p.click('#aj-cores [data-opcao="rubi"]')
        p.wait_for_selector('html[data-cor="rubi"]', state='attached')
        self.assertEqual(p.evaluate("document.activeElement.dataset.opcao"), 'rubi')  # o foco continua no botão tocado
        p.reload(); self.pronto()
        self.assertEqual([self.html('visual'), self.html('cor')], ['castelo', 'rubi'])
        self.assertEqual(p.evaluate("localStorage.getItem('agenda-visual')"), 'da agenda')
        self.go('config')
        self.assertEqual(p.get_attribute('#aj-cores [data-opcao="rubi"]', 'aria-pressed'), 'true')
        # Voltar ao Castelo depois de olhar outro tema mantém a cor escolhida.
        p.click('#aj-temas [data-opcao="formas"]'); p.wait_for_selector('html[data-visual="formas"]', state='attached')
        p.click('#aj-temas [data-opcao="castelo"]'); p.wait_for_selector('html[data-visual="castelo"]', state='attached')
        self.assertEqual(self.html('cor'), 'rubi')

    def test_desenho_so_aparece_nos_azulejos(self):
        self.escolhido('azulejo'); self.login(); self.go('config')
        p = self.page
        self.assertTrue(p.is_visible('#aj-campo-desenho'))
        p.click('#aj-desenhos [data-opcao="ladrilho"]')
        p.wait_for_selector('html[data-desenho="ladrilho"]', state='attached')
        p.click('#aj-temas [data-opcao="sumi"]')
        p.wait_for_selector('html[data-visual="sumi"]', state='attached')
        self.assertTrue(p.is_hidden('#aj-campo-desenho'))
        self.assertIsNone(self.html('desenho'))

    def test_voltar_ao_cafe_desfaz_tudo(self):
        self.escolhido('reino'); self.login(); self.go('config')
        self.page.click('#aj-temas [data-opcao="cafe"]')
        self.page.wait_for_selector('html:not([data-visual])', state='attached')
        self.assertEqual(self.page.get_attribute('meta[name="theme-color"]', 'content'), '#3B2416')
        self.go('mes')
        self.assertTrue(self.page.is_hidden('#heroi'))
        self.assertEqual(self.ligado('#olho'), 'cabecalho')
        self.assertIn('Saldo atual', self.page.inner_text('#tela-mes'))

    def test_saldo_fica_na_cena_em_todos_os_temas(self):
        for tema in TEMAS:
            with self.subTest(tema=tema):
                self.ctx.close(); self.setUp()
                self.escolhido(tema); self.login()
                p = self.page
                self.assertIn('Saldo atual', p.inner_text('#heroi-saldo'))
                self.assertNotIn('Saldo atual', p.inner_text('#tela-mes'))  # não aparece duas vezes
                self.assertTrue(p.is_hidden('#cabecalho'))
                self.assertEqual(self.ligado('#olho'), 'heroi-placa')
                p.click('#olho')
                self.assertTrue(p.eval_on_selector('#heroi-saldo .num', 'e => getComputedStyle(e).filter').startswith('blur'))
                self.go('tags')
                self.assertTrue(p.is_hidden('#heroi'))
                self.assertTrue(p.is_visible('#cabecalho'))
                self.assertEqual(self.ligado('#olho'), 'cabecalho')

    def test_ao_rolar_a_barra_do_alto_volta_com_o_olho(self):
        self.escolhido('castelo'); self.login()
        p = self.page
        p.evaluate("document.querySelector('#tela-mes').style.minHeight = '2000px'; window.scrollTo(0, 300)")
        p.wait_for_selector('#app.rolou', state='attached')
        self.assertTrue(p.is_visible('#cabecalho-titulo'))
        self.assertEqual(self.ligado('#olho'), 'cabecalho')
        p.evaluate("window.scrollTo(0, 0)")
        p.wait_for_selector('#app:not(.rolou)', state='attached')
        self.assertEqual(self.ligado('#olho'), 'heroi-placa')

    def test_entrada_ja_abre_no_tema_e_a_cor_da_barra_do_celular_acompanha(self):
        self.escolhido('reino', 'vulcao', modo='escuro'); self.open()
        p = self.page
        p.wait_for_selector('#tela-login')
        self.assertEqual([self.html('visual'), self.html('cor'), self.html('tema')], ['reino', 'vulcao', 'escuro'])
        alto = p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--heroi').trim()")
        self.assertEqual(p.get_attribute('meta[name="theme-color"]', 'content'), alto)

    def test_escolha_quebrada_abre_no_cafe(self):
        self.page.add_init_script("localStorage.setItem('financas-visual', '{\"tema\":\"inexistente\",\"cor\":\"x\"}');")
        self.login()
        self.assertIsNone(self.html('visual'))

    def test_desenho_nunca_fica_por_baixo_do_saldo(self):
        # Saldo comprido, no celular estreito e no largo: galho, folhas e sol começam depois do texto.
        for tema, peca in [('sumi', '.flor'), ('formas', '.folha, .sol > circle')]:
            for largura in [320, 360, 390, 412]:
                with self.subTest(tema=tema, largura=largura):
                    self.ctx.close(); self.setUp()
                    self.page.set_viewport_size({'width': largura, 'height': 800})
                    self.escolhido(tema); self.login()
                    sobra = self.page.evaluate("""(peca) => {
                      const n = document.querySelector('#heroi-saldo .num'); n.textContent = '-R$ 117.098,20';
                      const textos = [...document.querySelectorAll('#heroi-saldo > *, #olho .ti, #heroi-titulo')].map((e) => e.getBoundingClientRect());
                      const bate = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
                      return [...document.querySelectorAll('#heroi-arte :is(' + peca + ')')].filter((d) => textos.some((t) => bate(d.getBoundingClientRect(), t))).length; }""", peca)
                    self.assertEqual(sobra, 0)

    def test_nenhuma_tela_passa_da_largura(self):
        for tema in TEMAS:
            with self.subTest(tema=tema):
                self.ctx.close(); self.setUp()
                self.page.set_viewport_size({'width': 320, 'height': 700})
                self.escolhido(tema); self.login()
                for tela in ['mes', 'orcamento', 'ano', 'tags', 'config', 'reembolsos']:  # Gráficos fica de fora: o Chart.js daqui é de mentira e não encolhe o canvas
                    self.go(tela)
                    self.assertLessEqual(self.page.evaluate('document.documentElement.scrollWidth'), 320, tela)

    def test_no_computador_titulo_e_saldo_comecam_onde_comeca_o_conteudo(self):
        for tema in TEMAS:
            for largura in [760, 1280, 2866]:  # 2866: tela de 1920 com o navegador em 67%
                with self.subTest(tema=tema, largura=largura):
                    self.ctx.close(); self.setUp()
                    self.page.set_viewport_size({'width': largura, 'height': 900})
                    self.escolhido(tema); self.login()
                    p = self.page
                    esquerda = lambda sel: p.eval_on_selector(sel, 'e => e.getBoundingClientRect().left')
                    conteudo = p.evaluate("(() => { const m = document.querySelector('main'); return m.getBoundingClientRect().left + parseFloat(getComputedStyle(m).paddingLeft); })()")
                    self.assertAlmostEqual(esquerda('#heroi-titulo'), conteudo, delta=1)
                    self.assertAlmostEqual(esquerda('.heroi-placa' if tema in ('castelo', 'reino', 'biblioteca') else '#heroi-saldo .rotulo'), conteudo, delta=5)
                    self.go('orcamento')
                    self.assertAlmostEqual(esquerda('#cabecalho-titulo'), conteudo, delta=1)

    def test_no_computador_as_montanhas_comecam_depois_do_saldo(self):
        for largura in [720, 1000, 1280, 1920, 2866]:
            with self.subTest(largura=largura):
                self.ctx.close(); self.setUp()
                self.page.set_viewport_size({'width': largura, 'height': 900})
                self.escolhido('sumi'); self.login()
                folga = self.page.evaluate("""(() => { const n = document.querySelector('#heroi-saldo .num'); n.textContent = '-R$ 117.098,20';
                  const r = document.createRange(); r.selectNodeContents(n);
                  return Math.min(...[...document.querySelectorAll('#heroi-arte .arte-larga path')].map((m) => m.getBoundingClientRect().left)) - r.getBoundingClientRect().right; })()""")
                self.assertGreater(folga, 0)

    def test_hoje_com_gasto_e_entrada_cabe_no_celular(self):
        # O enfeite da linha de hoje caía em cima do "+" ("+R$ 20,00" parecia "-R$ 20,00"), e a data quebrava em duas linhas.
        p = self.page
        p.set_viewport_size({'width': 360, 'height': 740})
        self.login()
        linha = lambda kind, valor: dict(owner_id='u1', kind=kind, amount_cents=valor, description='x', purchase_date=self.TODAY,
                                         competence_date=self.TODAY, tag_id=None, payment='pix' if kind == 'gasto' else None)
        medir = """() => {
          const [data, enfeite, valor] = document.querySelector('.dia.hoje .dia-topo').children, e = getComputedStyle(enfeite, '::before');
          const v = valor.getBoundingClientRect(), l = enfeite.getBoundingClientRect(), alto = l.top + parseFloat(e.top);
          const aparece = e.visibility === 'visible', naMesmaAltura = alto < v.bottom && alto + parseFloat(e.height) > v.top;
          return { aparece, cobre: aparece && naMesmaAltura && l.left + parseFloat(e.width) > v.left, altura: data.clientHeight,
            cortada: data.scrollWidth > data.clientWidth, foraDaTela: v.right > innerWidth || v.left < 0 }; }"""
        def por_tema():
            r = {}
            for tema, cor in TEMAS.items():
                p.evaluate("(v) => { escolherVisual(v); return router.go('mes'); }", dict(tema=tema, cor=cor, desenho='petala' if tema == 'azulejo' else ''))
                self.pronto(); r[tema] = p.evaluate(medir)
            return r
        self.seed('transactions', [linha('gasto', 990)])
        folgado = por_tema()
        self.assertEqual([t for t, m in folgado.items() if not m['aparece']], [])
        for extra in ([linha('receita', 2000)], [linha('gasto', 1565624), linha('receita', 4757056)]):
            self.seed('transactions', extra)
            ruins = {t: m for t, m in por_tema().items() if m['cobre'] or m['cortada'] or m['foraDaTela'] or m['altura'] != folgado[t]['altura']}
            self.assertEqual(ruins, {})

    def test_limite_estourado_e_uma_barra_lisa_na_cor_de_alerta(self):
        self.login(); p = self.page
        self.seed('tags', [dict(name=n, color='#C68B59', icon='tag', parent_id=None, archived=False, created_by='u1') for n in ('Casa', 'Lazer')])
        t = {x['name']: x['id'] for x in self.db('tags')}
        self.seed('budgets', [dict(owner_id='u1', tag_id=i, monthly_cents=10000) for i in t.values()])
        self.seed('transactions', [dict(owner_id='u1', kind='gasto', amount_cents=v, description='x', purchase_date=self.TODAY, competence_date=self.TODAY,
                                        tag_id=t[n], payment='pix') for n, v in (('Casa', 3000), ('Lazer', 15000))])
        ler = """() => { const e = (s) => getComputedStyle(document.querySelector(`#orcamentos .barra${s} > div`));
          const cor = (v) => { const d = document.body.appendChild(document.createElement('div')); d.style.color = v; const c = getComputedStyle(d).color; d.remove(); return c; };
          return { desenho: e('.estourou').backgroundImage, alerta: e('.estourou').backgroundColor === cor('var(--alerta)'), igualEmDia: e('.estourou').backgroundColor === e(':not(.estourou)').backgroundColor }; }"""
        for tema, cor in TEMAS.items():
            p.evaluate("async (v) => { escolherVisual(v); state.tags = await store.list('tags'); return router.go('mes'); }", dict(tema=tema, cor=cor, desenho='petala' if tema == 'azulejo' else ''))
            self.pronto()
            self.assertEqual(p.evaluate(ler), {'desenho': 'none', 'alerta': True, 'igualEmDia': False}, tema)
