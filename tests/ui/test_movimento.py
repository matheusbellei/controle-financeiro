import json
from harness import UITest


class Movimento(UITest):
    MOV = 'tudo'

    def tema(self, nome, cor):
        v = json.dumps({'tema': nome, 'cor': cor, 'desenho': ''})
        self.page.add_init_script(f"localStorage.setItem('financas-visual', {json.dumps(v)})")

    def lancar(self, valor='48,90', desc='Padaria'):
        p = self.page
        p.click('#novo-lancamento')
        p.fill('#lanc-valor', valor); p.fill('#lanc-desc', desc); p.click('#lanc-salvar')

    def parado(self):
        # Espera tudo o que tem fim terminar: animações e a limpeza dos números que rolaram.
        self.page.wait_for_selector('body:not(:has(.rola))', state='attached')
        self.page.evaluate("Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().endTime < 9e9).map((a) => a.finished.catch(() => {}))).then(() => 1)")

    def t(self, sel): return self.page.inner_text(sel).replace('\xa0', ' ')

    def test_salvar_termina_com_o_valor_certo_e_a_janela_limpa(self):
        self.login()
        self.lancar()
        self.assertTrue(self.page.evaluate("document.querySelector('#modal').inert"))  # já saindo, não recebe toque nem foco
        self.parado()
        self.assertIn('R$ 48,90', self.t('#resumo-saiu'))
        self.assertIn('Padaria', self.t('#lista-mes'))
        self.page.wait_for_selector('#modal:empty', state='attached')
        self.assertEqual(self.page.evaluate("getComputedStyle(document.querySelector('#modal-fundo')).display"), 'none')

    def test_desfazer_no_meio_do_movimento_volta_ao_valor_certo(self):
        self.login()
        self.lancar(); self.parado()
        antes = self.t('#resumo-saiu')
        p = self.page
        p.locator('.item-abrir', has_text='Padaria').click()
        p.click('#lanc-excluir')
        p.locator('#aviso button', has_text='Desfazer').click()  # os números ainda estão rolando
        p.wait_for_selector('.item-abrir:has-text("Padaria")')
        self.parado()
        self.assertEqual(self.t('#resumo-saiu'), antes)

    def test_abrir_e_fechar_depressa_deixa_a_janela_aberta_e_inteira(self):
        self.login()
        p = self.page
        for _ in range(4): p.evaluate("document.querySelector('#novo-lancamento').click(); document.querySelector('#lanc-cancelar').click()")
        p.click('#novo-lancamento')
        p.wait_for_timeout(400)  # tempo de sobra para a limpeza da saída anterior, se ela não tivesse sido cancelada
        self.assertTrue(p.is_visible('#lanc-valor'))
        self.assertFalse(p.evaluate("document.querySelector('#modal').inert"))
        self.assertEqual(p.evaluate('document.activeElement.id'), 'lanc-valor')

    def test_meses_tocados_em_sequencia_param_no_mes_certo(self):
        self.login()
        p = self.page
        for _ in range(5): p.evaluate("document.querySelector('#mes-anterior').click()")
        self.assertEqual(p.inner_text('#tela-mes h1'), 'Junho 2026')  # o nome muda no toque, antes dos dados
        self.pronto(); self.parado()
        self.assertEqual(p.inner_text('#tela-mes h1'), 'Junho 2026')
        self.assertEqual(p.locator('.esperando').count(), 0)

    def test_tela_nova_vem_do_lado_do_botao_dela(self):
        self.login()
        p = self.page
        for t in ['orcamento', 'dashboards', 'tags', 'config', 'mes']: self.go(t)
        self.parado()
        # De onde o primeiro bloco da tela parte, no instante em que ela abre.
        partida = lambda tela: p.evaluate("""(t) => { document.querySelector(`[data-tela="${t}"]`).click();
          const a = document.querySelector('#tela-' + t).firstElementChild.getAnimations().at(-1); return a ? a.effect.getKeyframes()[0].transform : null; }""", tela)
        for tela, de in [('orcamento', 'translateX(14px)'), ('mes', 'translateX(-14px)'), ('dashboards', 'translateX(14px)'), ('orcamento', 'translateX(-14px)'),
                         ('tags', 'translateX(14px)'), ('config', 'translateY(8px)'), ('mes', 'translateX(-14px)')]:
            self.assertEqual(partida(tela), de, tela)
            self.pronto()
        self.parado()
        self.assertIsNone(partida('mes'))  # tocar na tela já aberta não a faz entrar de novo

    def test_aparelho_que_pede_menos_movimento_deixa_tudo_parado(self):
        self.page.emulate_media(reduced_motion='reduce')
        self.tema('castelo', 'rubi')
        self.login()
        p = self.page
        mexendo = lambda: p.evaluate('document.getAnimations().length')
        self.lancar(); self.assertEqual(mexendo(), 0)
        p.evaluate("document.querySelector('#resumo-detalhes').open = true"); self.assertEqual(mexendo(), 0)
        p.click('#mes-anterior'); self.assertEqual(mexendo(), 0)
        p.click('#menu-botao'); self.assertEqual(mexendo(), 0)
        p.click('#menu [data-tela="config"]'); self.assertEqual(mexendo(), 0)
        p.click('#aj-temas [data-opcao="reino"]'); p.wait_for_selector('html[data-visual="reino"]', state='attached'); self.assertEqual(mexendo(), 0)
        self.go('mes')
        self.assertEqual(p.locator('.cena-viva').count(), 0)

    def test_cena_so_vive_no_mes(self):
        self.tema('castelo', 'ametista')
        self.login()
        p = self.page
        p.wait_for_selector('#heroi-arte.viva .cena-viva', state='attached')
        self.go('tags')
        p.wait_for_selector('#heroi-arte:not(.viva)', state='attached')

    def test_animacoes_sem_opcao_nas_configuracoes_so_param_se_o_aparelho_pedir(self):
        self.page.add_init_script("localStorage.setItem('financas-animacoes', 'nada')")  # escolha de quando havia a opção: não vale mais
        self.tema('castelo', 'ametista')
        self.login()
        p = self.page
        self.assertEqual(p.get_attribute('html', 'data-mov'), 'tudo')
        self.go('config')
        self.assertNotIn('nimaç', p.inner_text('#tela-config'))
        self.go('mes')
        p.wait_for_selector('#heroi-arte.viva .cena-viva', state='attached')
        p.emulate_media(reduced_motion='reduce')  # mudou no aparelho com o app aberto
        p.wait_for_selector('html[data-mov="nada"] #heroi-arte:not(:has(.cena-viva))', state='attached')
        p.emulate_media(reduced_motion='no-preference')
        p.wait_for_selector('html[data-mov="tudo"] #heroi-arte.viva .cena-viva', state='attached')

    def test_cena_reage_sem_erro_em_todos_os_temas(self):
        for nome, cor in [('azulejo', 'jade'), ('castelo', 'corvo'), ('reino', 'gelo'), ('biblioteca', 'ambar'), ('formas', 'oceano'), ('sumi', 'ume')]:
            with self.subTest(tema=nome):
                self.ctx.close(); self.setUp()
                self.tema(nome, cor); self.login()
                p = self.page
                p.wait_for_selector('#heroi-arte.viva', state='attached')
                p.evaluate("Cena.chegar(); Cena.reagir(); Cena.reagir()")
                self.lancar(); p.wait_for_timeout(500)
                self.assertEqual(self.errors, [])

    def test_cena_descansa_sem_ninguem_mexer_e_acorda_no_toque(self):
        self.page.add_init_script("{ const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 60000 ? 700 : ms, ...a); }")  # 1 minuto em 0,7 s
        self.tema('reino', 'aurora')
        self.login()
        p = self.page
        p.wait_for_selector('#heroi-arte.viva .cena-viva', state='attached')
        quadro = lambda: p.evaluate("document.querySelector('.cena-viva').toDataURL()")
        p.wait_for_selector('#heroi-arte:not(.viva)', state='attached')
        antes = quadro(); p.wait_for_timeout(500)
        self.assertEqual(quadro(), antes)
        p.mouse.click(200, 600)
        p.wait_for_selector('#heroi-arte.viva', state='attached')
        p.wait_for_timeout(400)
        self.assertNotEqual(quadro(), antes)

    def test_tema_tocado_depressa_vale_o_ultimo(self):
        self.login()
        self.go('config')
        p = self.page
        for t in ['castelo', 'sumi', 'formas']: p.click(f'#aj-temas [data-opcao="{t}"]')
        p.wait_for_selector('html[data-visual="formas"]', state='attached')
        p.wait_for_timeout(900)
        self.assertEqual(p.get_attribute('html', 'data-visual'), 'formas')

    def test_petalas_nao_passam_por_tras_do_saldo(self):
        self.tema('sumi', 'sakura')
        self.login()
        p = self.page
        for largura in (320, 360, 412):
            p.set_viewport_size({'width': largura, 'height': 740})
            saldo, petala = p.evaluate('''() => {
              const fim = Math.max(...[...document.querySelectorAll('#heroi-placa *')].map((e) => e.getBoundingClientRect().right));
              let x = 9999;
              for (const e of document.querySelectorAll('#heroi-arte .petala')) { const a = e.getAnimations()[0], t = a.effect.getComputedTiming(); a.pause(); for (let k = 0; k <= 20; k++) { a.currentTime = t.delay + t.duration * k / 20; if (getComputedStyle(e).opacity > .05) x = Math.min(x, e.getBoundingClientRect().left); } }
              return [fim, x]; }''')
            self.assertGreater(petala, saldo - 2, largura)

    def test_tema_que_chega_depois_de_sair_das_configuracoes_desenha_a_cena(self):
        self.login(); self.go('config')
        p = self.page
        p.evaluate("() => { window.prepararVisual = () => [new Promise((ok) => setTimeout(ok, 300))]; }")
        p.evaluate("document.querySelector('#aj-temas [data-opcao=castelo]').click(); document.querySelector('#barra-nav [data-tela=mes]').click()")
        p.wait_for_selector('html[data-visual="castelo"]', state='attached')
        p.wait_for_selector('#heroi-arte.viva .cena-viva', state='attached')
        self.assertIn('Saldo atual', p.inner_text('#heroi-saldo'))

    def test_toque_enquanto_o_tema_se_abre_nao_se_perde(self):
        self.tema('castelo', 'ametista'); self.login(); self.go('config')
        p = self.page
        p.evaluate("window.prepararVisual = () => []; document.querySelector('#aj-cores').scrollIntoView({ block: 'center' })")
        r = p.locator('#aj-cores [data-opcao="esmeralda"]').bounding_box()
        p.evaluate("new Promise((ok) => { document.querySelector('#aj-cores [data-opcao=rubi]').click(); setTimeout(ok, 150); })")
        p.mouse.click(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
        p.wait_for_selector('html[data-cor="esmeralda"]', state='attached')

    def test_cena_se_refaz_quando_a_janela_mudou_com_a_pessoa_em_outra_tela(self):
        self.tema('reino', 'aurora')
        # A tira da cena demora meio segundo: dá tempo de sair do Mês antes de ela chegar.
        self.page.add_init_script("{ const d = HTMLImageElement.prototype.decode; HTMLImageElement.prototype.decode = function () { return new Promise((ok) => setTimeout(ok, 500)).then(() => d.call(this)); }; }")
        self.login()
        p = self.page
        def inteira():  # sem wait_for_function: a política de segurança da página bloqueia o eval que ele usa
            for _ in range(60):
                if p.evaluate("() => { const a = document.querySelector('#heroi-arte'), c = a.querySelector('.cena-viva'); return a.matches('.viva') && a.clientWidth > 0 && !!c && c.getBoundingClientRect().width >= a.clientWidth; }"): return
                p.wait_for_timeout(50)
            self.fail('a cena não voltou inteira')
        self.go('orcamento'); p.wait_for_selector('#heroi-arte .cena-viva', state='attached')
        self.go('mes'); inteira()
        self.go('orcamento'); p.set_viewport_size({'width': 1100, 'height': 700}); p.wait_for_timeout(300)
        self.go('mes'); inteira()

    def test_voltar_depressa_ao_mes_nao_corta_a_entrada_da_cena(self):
        self.tema('formas', 'oceano')
        self.login()
        p = self.page
        ir = lambda tela: p.evaluate("(t) => document.querySelector(`#barra-nav [data-tela=${t}]`).click()", tela)
        ir('orcamento'); ir('mes'); p.wait_for_selector('#heroi-arte.entrando')
        p.wait_for_timeout(1000)
        ir('orcamento'); ir('mes')
        p.wait_for_timeout(900)  # passou o 1,6 s da primeira entrada; a segunda está no meio
        self.assertTrue(p.evaluate("document.querySelector('#heroi-arte').matches('.entrando')"))
        p.wait_for_selector('#heroi-arte:not(.entrando)')

    def test_mudar_de_mes_no_meio_do_por_do_sol_troca_as_folhas_e_deixa_o_sol_seguir(self):
        self.tema('formas', 'oceano')
        self.login()
        p = self.page
        p.wait_for_selector('#heroi-arte.viva', state='attached')
        cheias = "document.querySelectorAll('#heroi-arte .folha.cheia').length"
        p.evaluate("() => { window.sol = document.querySelector('#heroi-arte .sol'); Cena.reagir(); }")
        p.click('#mes-anterior'); self.pronto()
        self.assertEqual(p.evaluate(cheias), 9)  # mês que já passou: todas cheias
        self.assertTrue(p.evaluate("document.querySelector('#heroi-arte .sol') === window.sol && document.querySelector('#heroi-arte').matches('.acontece')"))
        p.click('#mes-seguinte'); p.click('#mes-seguinte'); self.pronto()
        self.assertEqual(p.evaluate(cheias), 0)  # mês que ainda não começou
