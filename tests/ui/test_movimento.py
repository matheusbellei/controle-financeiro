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

    def test_desligadas_nada_se_mexe(self):
        self.page.add_init_script("localStorage.setItem('financas-animacoes', 'nada')")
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

    def test_cena_so_vive_no_mes_e_com_animacoes_completas(self):
        self.tema('castelo', 'ametista')
        self.login()
        p = self.page
        p.wait_for_selector('#heroi-arte.viva .cena-viva', state='attached')
        self.go('tags')
        p.wait_for_selector('#heroi-arte:not(.viva)', state='attached')
        self.go('config')
        p.click('#mov-opcoes [data-nivel="uso"]')
        self.assertEqual(p.get_attribute('#mov-opcoes [data-nivel="uso"]', 'aria-pressed'), 'true')
        self.go('mes')
        p.wait_for_timeout(300)
        self.assertEqual(p.locator('.cena-viva').count(), 0)
        p.reload(); self.pronto()
        self.assertEqual(p.get_attribute('html', 'data-mov'), 'uso')  # fica lembrado

    def test_quem_pede_menos_movimento_no_aparelho_comeca_sem_animacao(self):
        p = self.page
        p.emulate_media(reduced_motion='reduce')
        p.add_init_script("if (!sessionStorage.getItem('v')) { sessionStorage.setItem('v', 1); localStorage.removeItem('financas-animacoes'); }")
        self.login()
        self.assertEqual(p.get_attribute('html', 'data-mov'), 'nada')
        self.go('config')
        self.assertEqual(p.get_attribute('#mov-opcoes [data-nivel="nada"]', 'aria-pressed'), 'true')
        p.click('#mov-opcoes [data-nivel="tudo"]')
        p.reload(); self.pronto()
        self.assertEqual(p.get_attribute('html', 'data-mov'), 'tudo')  # a escolha no app vale mais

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
