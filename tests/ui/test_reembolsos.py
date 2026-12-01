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
        return self.page.inner_text(sel).replace('\xa0', ' ')

    def devolucao_50(self):
        return dict(owner_id='u1', kind='gasto', amount_cents=-5000, description='Devolução: Minecraft',
                    purchase_date='2026-11-10', competence_date='2026-11-10', payment=None, reembolso_de='c1')

    def test_saldo_atual_mostra_reembolsos_a_receber_dentro_do_cartao(self):
        self.preparar([self.devolucao_50()])
        self.assertIn('Reembolsos a receber R$ 25,00 · 1 item', self.t('#resumo-a-receber'))
        self.assertIn('id="resumo-a-receber"', self.page.inner_html('#cartao-hoje'))

    def test_devolucao_reduz_o_gasto_do_mes_e_nao_muda_o_saldo_pelo_que_falta(self):
        self.preparar([self.devolucao_50()])
        self.assertIn('só gastos R$ 50,00', self.t('#resumo-so-gastos'))  # 100 − 50 devolvidos

    def test_item_mostra_devolvido_e_falta(self):
        self.preparar([self.devolucao_50()])
        det = self.page.inner_text('.item:has(.desc:text-is("Minecraft")) .det').replace('\xa0', ' ')
        self.assertIn('devolvido R$ 50,00', det)
        self.assertIn('falta R$ 25,00', det)

    def test_sem_devolucao_tudo_menos_minha_parte_esta_a_receber(self):
        self.preparar()
        self.assertIn('Reembolsos a receber R$ 75,00', self.t('#resumo-a-receber'))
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
        self.assertIn('Reembolsos a receber R$ 50,00', self.t('#resumo-a-receber'))  # 75 − 25 devolvidos

    def test_excluir_compra_apaga_as_devolucoes_ligadas(self):
        self.preparar([self.devolucao_50()])
        self.page.click('.item:has(.desc:text-is("Minecraft")) .excluir')
        self.assertIn('Também apaga as devoluções', self.t('#modal'))
        self.page.click('#excluir-confirmar')
        self.page.wait_for_selector('#modal', state='hidden')
        self.assertEqual([r for r in self.db('transactions') if r.get('reembolso_de')], [])


class MinhaParteNoFormulario(UITest):
    def setUp(self):
        super().setUp()
        self.login()
        self.page.reload(); self.pronto()

    def t(self, sel):
        return self.page.inner_text(sel).replace('\xa0', ' ')

    def test_minha_parte_entra_no_banco(self):
        p = self.page
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'Minecraft')
        p.fill('#lanc-minha', '25,00'); p.click('#lanc-salvar'); p.wait_for_selector('#modal-fundo', state='hidden')
        rows = [r for r in self.db('transactions') if r.get('description') == 'Minecraft']
        self.assertEqual((rows[0]['amount_cents'], rows[0]['minha_parte_cents']), (10000, 2500))

    def test_minha_parte_nao_pode_passar_do_valor(self):
        p = self.page
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'X')
        p.fill('#lanc-minha', '150,00'); p.click('#lanc-salvar')
        self.assertIn('entre R$ 0,00 e o valor', self.t('#lanc-erro'))

    def test_parcelado_divide_minha_parte_entre_as_parcelas(self):
        p = self.page
        p.click('#novo-lancamento'); p.click('[data-pag="credito"]')
        p.fill('#lanc-valor', '100,00'); p.fill('#lanc-desc', 'Mouse')
        p.select_option('#lanc-parcelas', '2'); p.fill('#lanc-minha', '25,00')
        p.click('#lanc-salvar'); p.wait_for_selector('#modal-fundo', state='hidden')
        rows = [r for r in self.db('transactions') if r.get('description') == 'Mouse']
        self.assertEqual(sorted(r['minha_parte_cents'] for r in rows), [1250, 1250])

    def test_estorno_antigo_nao_aparece_para_lancamento_novo(self):
        self.page.click('#novo-lancamento')
        self.assertTrue(self.page.is_hidden('#campo-estorno'))
        self.assertTrue(self.page.is_visible('#campo-minha'))
