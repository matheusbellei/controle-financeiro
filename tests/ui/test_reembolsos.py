from harness import UITest


class ReembolsosNaTelaMes(UITest):
    """Minecraft no cartão: R$ 100, minha parte R$ 25, devolvidos R$ 50 em novembro. Falta R$ 25."""

    def preparar(self, devolucoes=()):
        self.login()
        base = dict(owner_id='u1', purchase_date='2026-11-02', competence_date='2026-11-02', payment='credito')
        self.seed('transactions', [dict(base, id='c1', kind='gasto', amount_cents=10000, minha_parte_cents=2500,
                                        description='Minecraft')] + list(devolucoes))
        self.page.reload(); self.pronto()

    def t(self, sel):
        self.detalhes()
        return self.page.inner_text(sel).replace('\xa0', ' ').replace('\n', ' ')

    def devolucao_50(self):
        return dict(owner_id='u1', kind='gasto', amount_cents=-5000, description='Devolução: Minecraft',
                    purchase_date='2026-11-10', competence_date='2026-11-10', payment=None, reembolso_de='c1')

    def test_reembolsos_a_receber_e_um_cartao_proprio(self):
        self.preparar([self.devolucao_50()])
        self.assertIn('A receber deste mês R$ 25,00', self.t('#resumo-a-receber'))
        self.assertEqual(self.page.locator('#cartao-hoje #resumo-a-receber').count(), 0)

    def test_devolucao_reduz_o_gasto_do_mes_e_nao_muda_o_saldo_pelo_que_falta(self):
        self.preparar([self.devolucao_50()])
        self.assertIn('R$ 50,00', self.t('#resumo-so-gastos'))  # 100 − 50 devolvidos

    def test_item_mostra_devolvido_e_falta(self):
        self.preparar([self.devolucao_50()])
        det = self.page.inner_text('.item:has(.desc:text-is("Minecraft")) .notas').replace('\xa0', ' ')
        self.assertIn('voltou R$ 50,00', det)
        self.assertIn('falta voltar R$ 25,00', det)

    def test_sem_devolucao_tudo_menos_minha_parte_esta_a_receber(self):
        self.preparar()
        self.assertIn('A receber deste mês R$ 75,00', self.t('#resumo-a-receber'))
        self.assertEqual(self.page.locator('.item .devolver').count(), 1)

    def test_registrar_devolucao_pela_lista(self):
        self.preparar()
        self.page.click('.item:has(.desc:text-is("Minecraft")) .devolver')
        self.assertEqual(self.page.input_value('#dev-valor').replace('\xa0', ' '), '75,00')
        self.page.fill('#dev-valor', '80,00')
        self.page.click('#dev-salvar')
        self.assertIn('passa do que falta', self.t('#dev-erro'))
        self.page.fill('#dev-valor', '25,00')
        self.page.click('#dev-salvar')
        self.page.wait_for_selector('#dev-salvar', state='detached')
        devs = [r for r in self.db('transactions') if r.get('reembolso_de') == 'c1']
        self.assertEqual(len(devs), 1)
        self.assertEqual(devs[0]['amount_cents'], -2500)
        self.assertEqual(devs[0]['description'], 'Devolução: Minecraft')
        self.assertIn('A receber deste mês R$ 50,00', self.t('#resumo-a-receber'))  # 75 − 25 devolvidos

    def test_devolucao_de_compra_extraordinaria_abate_do_extraordinario(self):
        self.preparar()
        c = next(r for r in self.db('transactions') if r['id'] == 'c1')
        self.page.evaluate("id => window.__TEST_STORE__.update('transactions', id, { extraordinario: true })", 'c1')
        self.page.reload(); self.pronto()
        self.page.click('.item:has(.desc:text-is("Minecraft")) .devolver')
        self.page.fill('#dev-valor', '25,00'); self.page.click('#dev-salvar')
        self.page.wait_for_selector('#dev-salvar', state='detached')
        self.pronto(); self.go('orcamento')
        self.assertIn('Extraordinários do mês: R$ 75,00', self.t('#orc-encaixe'))  # 100 − 25 devolvidos
        self.assertIn('R$ 0,00', self.t('#orc-gasto'))

    def test_excluir_compra_apaga_as_devolucoes_ligadas(self):
        self.preparar([self.devolucao_50()])
        self.page.click('.item:has(.desc:text-is("Minecraft")) .editar'); self.page.click('#lanc-excluir')
        self.page.wait_for_selector('#modal', state='hidden'); self.pronto()
        self.assertIn('excluído com 1 devolução', self.t('#aviso'))
        self.assertEqual([r for r in self.db('transactions') if r.get('reembolso_de')], [])


class MinhaParteNoFormulario(UITest):
    def setUp(self):
        super().setUp()
        self.login()
        self.page.reload(); self.pronto()

    def t(self, sel):
        self.detalhes()
        return self.page.inner_text(sel).replace('\xa0', ' ')

    def valor(self, sel): return self.page.input_value(sel).replace('\xa0', ' ').replace('R$ ', '')

    def dividir(self, total='100,00', desc='Jogo'):
        p = self.page
        p.click('#novo-lancamento'); p.fill('#lanc-valor', total); p.fill('#lanc-desc', desc)
        self.mais(); p.check('#lanc-dividido')

    def salvar(self):
        self.page.click('#lanc-salvar'); self.page.wait_for_selector('#modal-fundo', state='hidden')

    def gravados(self, desc='Jogo'): return [r for r in self.db('transactions') if r.get('description') == desc]

    def test_campo_so_aparece_ao_marcar_e_sugere_metade(self):
        p = self.page
        p.click('#novo-lancamento')
        self.assertTrue(p.is_hidden('#campo-dela'))
        p.fill('#lanc-valor', '100,00')
        self.mais(); p.check('#lanc-dividido')
        self.assertIn('Quanto é dela?', self.t('#campo-dela'))
        self.assertEqual(self.valor('#lanc-dela'), '50,00')
        self.assertIn('Você fica com R$ 50,00 · vão te devolver R$ 50,00', self.t('#lanc-dela-resumo'))

    def test_atalho_tudo_e_resumo_ao_digitar(self):
        self.dividir(); p = self.page
        p.click('[data-dela="tudo"]')
        self.assertIn('Você fica com R$ 0,00 · vão te devolver R$ 100,00', self.t('#lanc-dela-resumo'))
        p.fill('#lanc-dela', '75,00')
        self.assertIn('Você fica com R$ 25,00 · vão te devolver R$ 75,00', self.t('#lanc-dela-resumo'))
        p.click('[data-dela="metade"]')
        self.assertEqual(self.valor('#lanc-dela'), '50,00')

    def test_digito_a_parte_dela_e_o_banco_guarda_a_minha(self):
        self.dividir(); self.page.fill('#lanc-dela', '75,00'); self.salvar()
        self.assertEqual([(r['amount_cents'], r['minha_parte_cents']) for r in self.gravados()], [(10000, 2500)])

    def test_digitar_por_cima_da_sugestao_sem_apagar_antes(self):
        self.dividir(); p = self.page
        p.click('#lanc-dela'); p.wait_for_timeout(60); p.keyboard.type('7500')
        self.assertEqual(self.valor('#lanc-dela'), '75,00')
        p.click('#lanc-desc'); p.click('#lanc-dela'); p.wait_for_timeout(60); p.keyboard.press('End'); p.keyboard.press('Backspace')
        self.assertEqual(self.valor('#lanc-dela'), '7,50')  # o que já foi digitado se corrige normalmente

    def test_mudar_o_total_mantem_o_digitado_e_acompanha_os_atalhos(self):
        self.dividir(); p = self.page
        p.fill('#lanc-valor', '120,00'); self.assertEqual(self.valor('#lanc-dela'), '60,00')  # metade sugerida
        p.fill('#lanc-dela', '30,00'); p.fill('#lanc-valor', '150,00')
        self.assertEqual(self.valor('#lanc-dela'), '30,00')
        self.assertIn('Você fica com R$ 120,00 · vão te devolver R$ 30,00', self.t('#lanc-dela-resumo'))
        p.click('[data-dela="tudo"]'); p.fill('#lanc-valor', '200,00')
        self.assertEqual(self.valor('#lanc-dela'), '200,00')

    def test_mexer_numa_parcela_leva_junto_a_parte_dela_e_a_extraordinaria(self):
        p = self.page
        p.click('#novo-lancamento'); p.click('[data-pag="credito"]'); p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'Jogo')
        p.select_option('#lanc-parcelas', '2'); self.mais(); p.check('#lanc-extra'); p.check('#lanc-dividido'); p.click('[data-dela="tudo"]')
        p.fill('.parc-valor >> nth=0', '60,00')
        self.assertEqual([self.valor(x) for x in ('#lanc-valor', '#lanc-dela', '#lanc-extra-valor')], ['110,00'] * 3)
        self.assertIn('vão te devolver R$ 110,00', self.t('#lanc-dela-resumo'))
        self.salvar()
        self.assertEqual([(r['amount_cents'], r['minha_parte_cents'], r.get('extraordinario_cents')) for r in self.gravados()], [(6000, 0, None), (5000, 0, None)])

    def test_desmarcado_nao_grava_minha_parte(self):
        p = self.page
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'Sozinho')
        self.salvar()
        self.assertIsNone(self.gravados('Sozinho')[0].get('minha_parte_cents'))

    def test_parte_dela_nao_pode_passar_do_valor(self):
        self.dividir(); p = self.page
        p.fill('#lanc-dela', '150,00')
        self.assertIn('A parte dela não pode passar do valor', self.t('#lanc-dela-resumo'))
        p.click('#lanc-salvar')
        self.assertIn('entre R$ 0,00 e o valor', self.t('#lanc-erro'))

    def test_marcado_e_vazio_pede_o_valor(self):
        self.dividir(); p = self.page
        p.fill('#lanc-dela', ''); p.click('#lanc-salvar')
        self.assertIn('Informe quanto é dela', self.t('#lanc-erro'))

    def test_parcelado_divide_minha_parte_entre_as_parcelas(self):
        p = self.page
        p.click('#novo-lancamento'); p.click('[data-pag="credito"]')
        p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'Mouse')
        p.select_option('#lanc-parcelas', '2'); self.mais(); p.check('#lanc-dividido'); p.fill('#lanc-dela', '75,00')
        self.salvar()
        self.assertEqual(sorted(r['minha_parte_cents'] for r in self.gravados('Mouse')), [1250, 1250])

    def test_editar_compra_dividida_abre_marcado_e_desmarcar_limpa(self):
        self.dividir(); p = self.page
        p.fill('#lanc-dela', '70,00'); self.salvar()
        abrir = lambda: p.click('.item:has(.desc:text-is("Jogo")) .editar')
        abrir()
        self.assertTrue(p.is_checked('#lanc-dividido'))
        self.assertEqual(self.valor('#lanc-dela'), '70,00')
        self.salvar()
        self.assertEqual(self.gravados()[0]['minha_parte_cents'], 3000)  # abrir e salvar não muda nada
        abrir(); p.uncheck('#lanc-dividido'); self.salvar()
        self.assertIsNone(self.gravados()[0].get('minha_parte_cents'))

    def test_compra_toda_dela_continua_toda_dela_ao_corrigir_o_total(self):
        self.dividir(); p = self.page
        p.click('[data-dela="tudo"]'); self.salvar()
        p.click('.item:has(.desc:text-is("Jogo")) .editar')
        self.assertEqual(self.valor('#lanc-dela'), '100,00')
        p.fill('#lanc-valor', '120,00'); self.salvar()
        self.assertEqual([(r['amount_cents'], r['minha_parte_cents']) for r in self.gravados()], [(12000, 0)])

    def test_estorno_antigo_nao_aparece_para_lancamento_novo(self):
        self.page.click('#novo-lancamento')
        self.assertTrue(self.page.is_hidden('#campo-estorno'))
        self.mais(); self.assertTrue(self.page.is_visible('#campo-dividido'))


class TelaReembolsosAReceber(UITest):
    def preparar(self):
        self.login()
        b = dict(owner_id='u1', payment='credito', kind='gasto')
        self.seed('transactions', [
            dict(b, id='c1', amount_cents=10000, minha_parte_cents=2500, description='Minecraft', purchase_date='2026-10-05', competence_date='2026-11-10'),
            dict(b, id='d1', amount_cents=-5000, description='Devolução: Minecraft', purchase_date='2026-11-10', competence_date='2026-11-10', payment=None, reembolso_de='c1'),
            dict(b, id='c2', amount_cents=4000, minha_parte_cents=4000, description='Tudo meu', purchase_date='2026-11-02', competence_date='2026-11-02'),
        ])
        self.page.reload(); self.pronto()

    def t(self, sel):
        self.detalhes()
        return self.page.inner_text(sel).replace('\xa0', ' ')

    def test_menu_leva_a_tela_com_o_que_falta_de_qualquer_mes(self):
        self.preparar()
        self.page.click('#menu-botao'); self.page.click('#menu [data-tela="reembolsos"]')
        self.page.wait_for_selector('#reemb-total')
        self.assertIn('R$ 25,00', self.t('#reemb-total'))
        itens = self.page.locator('#reemb-lista .reemb')
        self.assertEqual(itens.count(), 1)
        txt = itens.first.inner_text().replace('\xa0', ' ').replace('\n', ' ')
        self.assertIn('Minecraft', txt); self.assertIn('falta R$ 25,00', txt); self.assertIn('voltou R$ 50,00 de R$ 75,00', txt)

    def test_registrar_devolucao_na_tela_e_ela_esvazia(self):
        self.preparar()
        self.page.click('#menu-botao'); self.page.click('#menu [data-tela="reembolsos"]')
        self.page.click('#reemb-lista .devolver')
        self.page.fill('#dev-valor', '25,00'); self.page.click('#dev-salvar')
        self.page.wait_for_selector('#reemb-lista', state='detached')
        self.assertIn('R$ 0,00', self.t('#reemb-total'))
        self.assertIn('Nada a receber', self.t('#tela-reembolsos'))

    def test_linha_do_saldo_atual_leva_para_a_tela(self):
        self.login()
        self.seed('transactions', [dict(owner_id='u1', kind='gasto', payment='pix', amount_cents=10000, minha_parte_cents=2500,
                                        description='Jogo', purchase_date='2026-11-02', competence_date='2026-11-02')])
        self.page.reload(); self.pronto()
        self.page.click('#resumo-a-receber')
        self.page.wait_for_selector('#reemb-total')
        self.assertIn('R$ 75,00', self.t('#reemb-total'))


class DevolucaoNoCartao(UITest):
    def test_estorno_no_cartao_cai_na_fatura(self):
        self.login()
        self.seed('transactions', [dict(owner_id='u1', id='c1', kind='gasto', payment='credito', amount_cents=11851, minha_parte_cents=0,
                                        description='Cobrança', purchase_date='2026-10-25', competence_date='2026-11-10')])
        self.page.reload(); self.pronto()
        self.page.click('.item .devolver')
        self.assertTrue(self.page.is_hidden('#dev-fatura-campo'))
        self.page.click('[data-como="cartao"]')
        self.page.fill('#dev-data', '2026-11-27')
        self.page.dispatch_event('#dev-data', 'input')
        self.assertEqual(self.page.input_value('#dev-fatura'), '2026-12-10')
        self.page.click('#dev-salvar'); self.page.wait_for_selector('#dev-salvar', state='detached')
        d = [r for r in self.db('transactions') if r.get('reembolso_de') == 'c1'][0]
        self.assertEqual((d['payment'], d['competence_date'], d['purchase_date']), ('credito', '2026-12-10', '2026-11-27'))


class EditarDevolucaoESelecoes(UITest):
    def preparar(self):
        self.login()
        b = dict(owner_id='u1', kind='gasto')
        self.seed('transactions', [
            dict(b, id='c1', payment='credito', amount_cents=10000, minha_parte_cents=2500, description='Jogo', purchase_date='2026-10-20', competence_date='2026-11-10'),
            dict(b, id='d1', payment=None, amount_cents=-5000, description='Devolução: Jogo', purchase_date='2026-11-02', competence_date='2026-11-02', reembolso_de='c1'),
        ])
        self.page.reload(); self.pronto()

    def test_editar_devolucao_abre_tela_simples_com_pix_dinheiro_cartao(self):
        self.preparar(); p = self.page
        p.click('.item:has(.desc:text-is("Devolução: Jogo")) .editar')
        self.assertIn('Editar devolução', p.inner_text('#modal'))
        self.assertEqual(p.locator('[data-como]').count(), 3)
        p.click('[data-como="dinheiro"]'); p.fill('#dev-valor', '30,00'); p.click('#dev-salvar')
        p.wait_for_selector('#dev-salvar', state='detached')
        d = [r for r in self.db('transactions') if r['id'] == 'd1'][0]
        self.assertEqual((d['amount_cents'], d['payment']), (-3000, 'dinheiro'))

    def test_tag_abre_lista_de_pilulas_e_escolher_preenche_o_select(self):
        self.login(); self.page.reload(); self.pronto(); p = self.page
        self.seed('tags', [dict(id='t1', owner_id='u1', name='Lazer', color='#E67E22', icon='mood-smile', archived=False, parent_id=None)])
        p.reload(); self.pronto()
        p.click('#novo-lancamento')
        self.assertTrue(p.is_hidden('#lanc-tag ~ .sel-caixa .sel-lista'))
        p.click('#lanc-tag ~ .sel-caixa .sel-btn')
        p.click('#lanc-tag ~ .sel-caixa .sel-op:has-text("Lazer")')
        self.assertEqual(p.input_value('#lanc-tag'), 't1')
        self.assertIn('Lazer', p.inner_text('#lanc-tag ~ .sel-caixa .sel-btn'))
        self.assertTrue(p.is_hidden('#lanc-tag ~ .sel-caixa .sel-lista'))

    def test_calendario_proprio_grava_a_data(self):
        self.login(); self.page.reload(); self.pronto(); p = self.page
        p.click('#novo-lancamento')
        p.click('#lanc-data ~ .data-btn')
        p.click('.cal-grade button[data-v$="-15"]')
        self.assertTrue(p.input_value('#lanc-data').endswith('-15'))
        self.assertIn('15', p.inner_text('#lanc-data ~ .data-btn'))


class SaldoAnteriorECombinados(UITest):
    def preparar(self, extra=()):
        self.login()
        b = dict(owner_id='u1', purchase_date='2026-10-05', competence_date='2026-10-05', payment=None)
        self.seed('transactions', [dict(b, kind='receita', amount_cents=100000, description='Salário out'),
                                   dict(b, kind='gasto', amount_cents=20000, description='Gasto out', payment='pix'),
                                   dict(owner_id='u1', kind='gasto', amount_cents=5000, description='Mercado nov', payment='pix',
                                        purchase_date='2026-11-03', competence_date='2026-11-03')] + list(extra))
        self.page.reload(); self.pronto()

    def t(self, sel):
        self.detalhes()
        return self.page.inner_text(sel).replace('\xa0', ' ').replace('\n', ' ')

    def test_saldo_anterior_soma_os_meses_antes_e_entra_no_livre_e_no_saldo_atual(self):
        self.preparar()
        self.assertIn('R$ 800,00', self.t('#resumo-anterior'))
        self.assertIn('R$ 750,00', self.t('#resumo-livre'))  # 800 herdados − 50 do mês

    def test_cupom_fecha_a_pendencia_sem_mexer_em_gasto_nem_saldo(self):
        self.preparar([dict(owner_id='u1', id='c1', kind='gasto', amount_cents=10000, minha_parte_cents=7500, description='Jogo',
                        payment='pix', purchase_date='2026-11-04', competence_date='2026-11-04')])
        self.assertIn('R$ 25,00', self.t('#resumo-a-receber'))
        self.page.click('.item:has(.desc:text-is("Jogo")) .devolver')
        self.page.click('[data-como="cupom"]')
        self.assertIn('desconto aplicado', self.t('#dev-nota'))
        self.page.click('#dev-salvar'); self.page.wait_for_selector('#dev-salvar', state='detached')
        row = next(r for r in self.db('transactions') if r['id'] == 'c1')
        self.assertEqual(row['reembolso_cupom_cents'], 2500)
        self.assertEqual(len([r for r in self.db('transactions') if r.get('reembolso_de')]), 0)  # nada de gasto negativo
        self.pronto(); self.assertEqual(self.page.locator('#resumo-a-receber').count(), 0)
        self.assertIn('R$ 150,00', self.t('#resumo-so-gastos'))  # 50 + 100, sem desconto

    def test_abatido_deixa_combinado_e_abater_no_novo_gasto_vira_devolucao(self):
        self.preparar([dict(owner_id='u1', id='c1', kind='gasto', amount_cents=10000, minha_parte_cents=7500, description='Jogo',
                        payment='pix', purchase_date='2026-11-04', competence_date='2026-11-04')])
        p = self.page
        p.click('.item:has(.desc:text-is("Jogo")) .devolver')
        p.click('[data-como="abatido"]'); self.assertIn('Fica combinado', self.t('#dev-nota'))
        p.click('#dev-salvar'); p.wait_for_selector('#dev-salvar', state='detached')
        self.assertEqual(next(r for r in self.db('transactions') if r['id'] == 'c1')['reembolso_combinado_cents'], 2500)
        self.assertIn('a abater em dívida futura', self.t('.item:has(.desc:text-is("Jogo"))'))
        self.assertIn('R$ 25,00', self.t('#resumo-a-receber'))  # segue pendente
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '139,93'); p.fill('#lanc-desc', 'Parcela do carro')
        p.wait_for_selector('#campo-abater:not([hidden])')
        self.assertIn('Abater R$ 25,00 de “Jogo” aqui?', self.t('#abater-lista'))
        p.check('#abater-lista input'); p.click('#lanc-salvar'); p.wait_for_selector('#modal-fundo', state='hidden')
        devs = [r for r in self.db('transactions') if r.get('reembolso_de') == 'c1']
        self.assertEqual([d['amount_cents'] for d in devs], [-2500])
        self.assertIsNone(next(r for r in self.db('transactions') if r['id'] == 'c1')['reembolso_combinado_cents'])
