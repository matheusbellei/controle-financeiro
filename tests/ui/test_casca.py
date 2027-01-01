from harness import UITest

class Casca(UITest):
    def test_senha_errada_mostra_mensagem(self):
        self.open()
        p = self.page
        p.fill('#login-email', 'matheus@x.com'); p.fill('#login-senha', 'errada'); p.click('#login-entrar')
        self.assertIn('E-mail ou senha incorretos.', p.inner_text('#login-erro'))
        self.assertFalse(p.is_visible('#tela-mes'))

    def test_login_abre_o_mes_atual(self):
        self.login()
        self.assertIn('Novembro 2026', self.page.inner_text('#mes-titulo'))

    def test_recarregar_mantem_login(self):
        self.login()
        self.page.reload()
        self.page.wait_for_selector('#tela-mes', state='visible')

    def test_menu_tem_todas_as_telas_e_sair(self):
        self.login()
        p = self.page
        p.click('#menu-botao')
        for t in ['mes', 'orcamento', 'dashboards', 'ano', 'reembolsos', 'tags', 'config']:
            self.assertTrue(p.is_visible(f'[data-tela="{t}"]'), t)
        for t in ['metas', 'recorrentes']: self.assertEqual(p.locator(f'[data-tela="{t}"]').count(), 0, t)
        p.click('#menu-sair')
        p.wait_for_selector('#tela-login', state='visible')

    def test_navega_pelo_menu(self):
        self.login()
        self.go('tags')
        self.assertFalse(self.page.is_visible('#tela-mes'))

    def test_nome_do_app(self):
        self.open()
        self.page.wait_for_selector('#tela-login', state='visible')
        self.assertEqual(self.page.title(), 'Controle de Finanças Pessoais')
        self.assertIn('Controle de Finanças Pessoais', self.page.inner_text('#tela-login'))
        self.assertNotIn('Café', self.page.inner_text('body'))  # nome antigo do app; hoje é só o nome de um tema, em Configurações

    def test_service_worker_desligado_nos_testes(self):
        self.login()
        self.assertEqual(self.page.evaluate('navigator.serviceWorker.getRegistrations().then((r) => r.length)'), 0)

    def test_versao_nova_recarrega_ao_voltar_mas_nunca_com_algo_por_salvar(self):
        self.login()
        p = self.page
        nova = {'last-modified': 'Fri, 01 Jan 2100 10:00:00 GMT'}
        p.route('**/', lambda r: r.fulfill(status=200, headers=nova, body='') if r.request.method == 'HEAD' else r.fallback())
        voltar = lambda: p.evaluate("window.marca = 1; window.dispatchEvent(new Event('focus'))")
        ficou = lambda: p.wait_for_timeout(250) or p.evaluate('window.marca') == 1
        p.click('#novo-lancamento'); voltar(); self.assertTrue(ficou(), 'recarregou com a janela aberta')
        p.click('#lanc-cancelar')
        self.go('config')
        p.locator('#config-nome').press_sequentially('x'); voltar(); self.assertTrue(ficou(), 'recarregou com um nome digitado e não salvo')
        self.go('mes')
        with p.expect_navigation(): voltar()
        self.pronto()
        self.assertTrue(p.is_visible('#tela-mes'))
        voltar(); self.assertTrue(ficou(), 'recarregou duas vezes pela mesma versão')

    def test_abrir_a_janela_no_computador_nao_anda_a_pagina(self):
        self.login()
        p = self.page
        # O Chrome do teste esconde a barra de rolagem; aqui a janela diz que ela tem 15 px.
        p.evaluate("Object.defineProperty(window, 'innerWidth', { value: document.documentElement.clientWidth + 15 })")
        folga = lambda: p.evaluate("[getComputedStyle(document.body).paddingRight, getComputedStyle(document.querySelector('#barra-nav')).right]")
        p.click('#novo-lancamento'); self.assertEqual(folga(), ['15px', '15px'])
        p.click('#lanc-cancelar'); self.assertEqual(folga(), ['0px', '0px'])
