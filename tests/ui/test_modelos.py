from harness import UITest

QUA = '2026-11-18'
_n = [0]
def B(date, ini, status='planned', titulo='Estudo', **kw):
    _n[0] += 1
    return dict({'id': f'm{_n[0]}', 'date': date, 'start_min': ini, 'end_min': ini + 60, 'kind': 'commitment', 'title': titulo,
                 'status': status, 'cancelled': False}, **kw)


class ModelosBase(UITest):
    TODAY = QUA  # quarta

    def entrar(self, **seeds):
        self.login()
        for t, linhas in seeds.items(): self.seed(t, linhas)
        self.page.reload(); self.page.wait_for_selector('#app', state='visible')
        self.ir('semana')

    def abrir(self):
        p = self.page
        p.click('#semana-modelos'); p.wait_for_selector('#modelos-janela')

    def blocos(self, de, ate):
        return sorted((b['date'], b['start_min'], b['title'], b['status']) for b in self.db()['blocks'] if de <= b['date'] <= ate and not b.get('cancelled'))


class TestSalvarModelo(ModelosBase):
    def test_salva_a_semana_como_modelo(self):
        self.entrar(blocks=[B('2026-11-16', 480, titulo='Gramática'), B('2026-11-18', 600, 'done', titulo='Leitura')]); p = self.page
        self.abrir()
        p.fill('#modelo-nome', 'Semana de prova'); p.click('#modelo-salvar')
        p.wait_for_function("window.__memdb.modelos.length === 1")
        m = self.db()['modelos'][0]
        self.assertEqual(m['nome'], 'Semana de prova')
        self.assertEqual([(i['dia'], i['start_min'], i['title']) for i in m['blocos']], [(1, 480, 'Gramática'), (3, 600, 'Leitura')])
        self.assertIn('Semana de prova', p.inner_text('#modelos-janela .modelo-item'))
        self.assertIn('2 blocos', p.inner_text('#modelos-janela .modelo-item'))

    def test_nome_vazio_repetido_e_semana_vazia(self):
        self.entrar(blocks=[B('2026-11-16', 480)], modelos=[{'id': 'M1', 'nome': 'Rotina', 'blocos': []}]); p = self.page
        self.abrir()
        p.click('#modelo-salvar')
        self.assertEqual(p.inner_text('#modelo-erro'), 'Dê um nome ao modelo.')
        p.evaluate("() => { window.__confirmOriginal = window.confirm; window.confirm = () => false; }")  # o harness aceita tudo
        p.fill('#modelo-nome', ' rotina '); p.click('#modelo-salvar')
        self.assertEqual(self.db()['modelos'][0]['blocos'], [])
        p.evaluate("() => { window.confirm = window.__confirmOriginal; }")
        p.click('#modelo-salvar')
        p.wait_for_function("window.__memdb.modelos[0].blocos.length === 1")
        self.assertEqual(len(self.db()['modelos']), 1)
        p.keyboard.press('Escape')
        p.click('#sem-prox'); self.abrir()
        p.fill('#modelo-nome', 'Vazia'); p.click('#modelo-salvar')
        self.assertEqual(p.inner_text('#modelo-erro'), 'Esta semana não tem blocos para salvar.')

    def test_excluir_modelo(self):
        self.entrar(modelos=[{'id': 'M1', 'nome': 'Rotina', 'blocos': []}]); p = self.page
        self.abrir()
        p.click('.modelo-item[data-modelo="M1"] .modelo-excluir')
        p.wait_for_function("window.__memdb.modelos.length === 0")
        self.assertEqual(p.locator('.modelo-item').count(), 0)


ITENS = [{'dia': 1, 'start_min': 420, 'end_min': 480, 'kind': 'commitment', 'title': 'Do modelo seg', 'category_id': None, 'card_id': None, 'item_id': None, 'lembrete_min': None, 'commitment_id': None},
         {'dia': 4, 'start_min': 420, 'end_min': 480, 'kind': 'commitment', 'title': 'Do modelo qui', 'category_id': None, 'card_id': None, 'item_id': None, 'lembrete_min': None, 'commitment_id': None}]


class TestAplicarModelo(ModelosBase):
    def preparar(self):
        self.entrar(modelos=[{'id': 'M1', 'nome': 'Rotina', 'blocos': ITENS}], blocks=[
            B('2026-11-17', 480, titulo='Ter passado'), B('2026-11-19', 480, titulo='Qui planejado'),
            B('2026-11-20', 480, 'done', titulo='Sex cumprido'), B('2026-11-21', 480, 'missed', titulo='Sab nao feito'),
            B('2026-11-23', 480, titulo='Prox planejado'), B('2026-11-24', 480, 'done', titulo='Prox cumprido')])

    def aplicar(self):
        p = self.page
        self.abrir(); p.click('.modelo-item[data-modelo="M1"] .modelo-aplicar')
        p.wait_for_selector('#modelo-aviso')

    def test_semana_seguinte_com_as_caixas_marcadas(self):
        self.preparar(); p = self.page
        p.click('#sem-prox'); self.aplicar()
        self.assertTrue(p.is_checked('#modelo-manter-cumpridos')); self.assertTrue(p.is_checked('#modelo-manter-nao-feitos'))
        self.assertIn('Manter os blocos marcados como cumpridos', p.inner_text('#modelo-aviso'))
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Sai 1 planejado.')
        p.uncheck('#modelo-manter-cumpridos')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Saem 1 planejado e 1 cumprido.')
        p.check('#modelo-manter-cumpridos')
        p.click('#modelo-confirmar')
        p.wait_for_function("window.__memdb.blocks.some(b => b.title === 'Do modelo qui')")
        self.assertEqual(self.blocos('2026-11-23', '2026-11-29'), [
            ('2026-11-23', 420, 'Do modelo seg', 'planned'), ('2026-11-24', 480, 'Prox cumprido', 'done'), ('2026-11-26', 420, 'Do modelo qui', 'planned')])

    def test_semana_atual_nao_mexe_nos_dias_passados_e_desmarcados_saem(self):
        self.preparar(); p = self.page
        self.aplicar()
        p.uncheck('#modelo-manter-cumpridos'); p.uncheck('#modelo-manter-nao-feitos')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Saem 1 planejado, 1 cumprido e 1 não feito.')
        p.click('#modelo-confirmar')
        p.wait_for_function("window.__memdb.blocks.some(b => b.title === 'Do modelo qui')")
        self.assertEqual(self.blocos('2026-11-16', '2026-11-22'), [('2026-11-17', 480, 'Ter passado', 'planned'), ('2026-11-19', 420, 'Do modelo qui', 'planned')])

    def test_cancelar_nao_muda_nada(self):
        self.preparar(); p = self.page
        antes = self.blocos('2026-11-16', '2026-11-29')
        self.aplicar(); p.click('#modelo-cancelar')
        self.assertEqual(self.blocos('2026-11-16', '2026-11-29'), antes)


class TestLimparEOrganizar(ModelosBase):
    def preparar(self):
        self.entrar(blocks=[
            B('2026-11-17', 480, titulo='Ter passado'), B('2026-11-19', 480, titulo='Qui planejado'), B('2026-11-19', 600, 'done', titulo='Qui cumprido'),
            B('2026-11-20', 480, titulo='Sex planejado')])

    def test_botao_chama_organizar_e_dias_passados_ficam_desativados(self):
        self.preparar(); p = self.page
        self.assertIn('Organizar', p.inner_text('#semana-modelos'))
        self.abrir()
        self.assertEqual(p.inner_text('#modelos-janela .menu-folha > h3'), 'Organizar')
        self.assertTrue(p.locator('#limpar-dia-escolha option[value="2026-11-17"]').is_disabled())
        self.assertEqual(p.input_value('#limpar-dia-escolha'), QUA)

    def test_limpar_dia_remove_so_o_planejado_do_dia(self):
        self.preparar(); p = self.page
        self.abrir()
        p.select_option('#limpar-dia-escolha', '2026-11-19'); p.click('#limpar-dia')
        p.wait_for_selector('#modelo-aviso')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Sai 1 planejado.')
        p.click('#modelo-confirmar')
        p.wait_for_function("!window.__memdb.blocks.some(b => b.title === 'Qui planejado' && !b.cancelled)")
        self.assertEqual(self.blocos('2026-11-16', '2026-11-22'), [
            ('2026-11-17', 480, 'Ter passado', 'planned'), ('2026-11-19', 600, 'Qui cumprido', 'done'), ('2026-11-20', 480, 'Sex planejado', 'planned')])

    def test_limpar_semana_nao_mexe_no_passado(self):
        self.preparar(); p = self.page
        self.abrir(); p.click('#limpar-semana')
        p.wait_for_selector('#modelo-aviso')
        p.uncheck('#modelo-manter-cumpridos')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Saem 2 planejados e 1 cumprido.')
        p.click('#modelo-confirmar')
        p.wait_for_function("!window.__memdb.blocks.some(b => b.title === 'Sex planejado' && !b.cancelled)")
        self.assertEqual(self.blocos('2026-11-16', '2026-11-22'), [('2026-11-17', 480, 'Ter passado', 'planned')])

    def test_substituir_o_dia_com_modelo_de_dia(self):
        self.entrar(modelos=[{'id': 'D1', 'nome': 'Dia de prova', 'tipo': 'dia', 'blocos': [dict(ITENS[0], dia=1)]}],
                    blocks=[B('2026-11-20', 480, titulo='Sex planejado')]); p = self.page
        self.abrir()
        self.assertEqual(p.inner_text('.modelo-item[data-modelo="D1"] .modelo-aplicar'), 'Substituir o dia')
        p.select_option('.modelo-item[data-modelo="D1"] .modelo-data', '2026-11-20')
        p.click('.modelo-item[data-modelo="D1"] .modelo-aplicar'); p.wait_for_selector('#modelo-aviso')
        p.click('#modelo-confirmar')
        p.wait_for_function("window.__memdb.blocks.some(b => b.title === 'Do modelo seg' && b.date === '2026-11-20')")
        self.assertEqual(self.blocos('2026-11-20', '2026-11-20'), [('2026-11-20', 420, 'Do modelo seg', 'planned')])

    def test_limpar_dia_tira_tambem_as_fixas_do_dia(self):
        self.entrar(commitments=[{'id': 'F1', 'title': 'Trabalho', 'days': [3, 4], 'start_min': 540, 'end_min': 1080, 'valid_from': '2026-11-01', 'valid_to': None}],
                    blocks=[B('2026-11-19', 480, titulo='Qui planejado')]); p = self.page
        self.abrir()
        p.select_option('#limpar-dia-escolha', '2026-11-19'); p.click('#limpar-dia')
        p.wait_for_selector('#modelo-aviso')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Saem 1 planejado e 1 fixa.')
        p.click('#modelo-confirmar')
        p.wait_for_function("window.__memdb.blocks.some(b => b.commitment_id === 'F1' && b.date === '2026-11-19' && b.cancelled)")
        dia = lambda d: [b for b in self.db()['blocks'] if b['date'] == d and not b.get('cancelled')]
        self.assertEqual(dia('2026-11-19'), [])
        self.assertFalse(any(b['commitment_id'] == 'F1' and b['date'] == '2026-11-18' for b in self.db()['blocks'] if b.get('commitment_id')))

    def test_seletor_de_semana_troca_os_dias_e_a_semana_limpa(self):
        self.entrar(blocks=[B('2026-11-24', 480, titulo='Prox planejado'), B('2026-11-19', 480, titulo='Qui planejado')]); p = self.page
        self.abrir()
        self.assertEqual(p.input_value('#limpar-semana-escolha'), '2026-11-16')
        p.select_option('#limpar-semana-escolha', '2026-11-23')
        self.assertEqual(p.input_value('#limpar-dia-escolha'), '2026-11-23')
        self.assertEqual(p.locator('#limpar-dia-escolha option').first.get_attribute('value'), '2026-11-23')
        p.click('#limpar-semana'); p.wait_for_selector('#modelo-aviso')
        self.assertEqual(p.inner_text('#modelo-contagem'), 'Sai 1 planejado.')
        p.click('#modelo-confirmar')
        p.wait_for_function("!window.__memdb.blocks.some(b => b.title === 'Prox planejado' && !b.cancelled)")
        self.assertEqual(self.blocos('2026-11-16', '2026-11-22'), [('2026-11-19', 480, 'Qui planejado', 'planned')])

    def test_titulos_e_abas_de_modelos(self):
        self.entrar(modelos=[{'id': 'M1', 'nome': 'Rotina', 'blocos': []}, {'id': 'D1', 'nome': 'Dia de prova', 'tipo': 'dia', 'blocos': []}]); p = self.page
        self.abrir()
        titulos = p.locator('#modelos-janela .org-secao h3').all_inner_texts()
        self.assertIn('Salvar esta semana como modelo', titulos); self.assertIn('Salvar um dia como modelo', titulos)
        self.assertEqual(p.locator('.modelo-item').count(), 1)
        self.assertEqual(p.get_attribute('.modelo-item', 'data-modelo'), 'D1')
        p.click('#modelos-aba-semana')
        self.assertEqual(p.get_attribute('.modelo-item', 'data-modelo'), 'M1')
        self.assertIn('Semanas (1)', p.inner_text('#modelos-aba-semana'))


class TestAjusteFixasNoModelo(ModelosBase):
    def test_opcao_grava_na_hora(self):
        self.entrar(); self.ir('ajustes'); p = self.page
        self.assertFalse(p.is_checked('#aj-modelos-fixas'))
        p.check('#aj-modelos-fixas')
        p.wait_for_function("window.__memdb.settings.length === 1 && window.__memdb.settings[0].modelos_com_fixas === true")
