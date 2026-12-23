"""Um teste para cada erro da revisão de 22/12."""
import json, pathlib, tempfile
from harness import UITest

LENTO = """(ms) => { const s = window.__TEST_STORE__; for (const k of ['list', 'insert', 'update']) { const f = s[k].bind(s);
  s[k] = async (...a) => { await new Promise((r) => setTimeout(r, ms)); return f(...a); }; } }"""

def tx(id, valor, dia, tag=None, kind='gasto', **k):
    return dict(dict(id=id, owner_id='u1', kind=kind, amount_cents=valor, description=id, purchase_date=dia, competence_date=dia,
                     tag_id=tag, payment='pix' if kind == 'gasto' else None), **k)

class Base(UITest):
    def preparar(self, txs=(), tags=(), limites=()):
        self.login()
        self.seed('tags', [dict(id=i, name=n, color='#C68B59', icon='tag', parent_id=None, archived=False) for i, n in tags])
        self.seed('transactions', list(txs)); self.seed('budgets', list(limites))
        self.page.reload(); self.page.wait_for_selector('#resumo-hoje'); self.pronto()

    def t(self, sel): return self.page.inner_text(sel).replace('\xa0', ' ').replace('\n', ' ')
    def fechou(self): self.page.wait_for_selector('#modal-fundo', state='hidden'); self.pronto()
    def linha(self, id): return next(t for t in self.db('transactions') if t['id'] == id)

    def importar(self, tabelas):
        f = pathlib.Path(tempfile.mkdtemp()) / 'b.json'; f.write_text(json.dumps(dict(app='controle-financas-pessoais', tabelas=tabelas)))
        self.go('config'); self.page.set_input_files('#importar-json', str(f)); self.page.wait_for_selector('#importar-resultado:has-text("importado")')


class Correcoes(Base):
    # ---- nada duplica ----
    def test_enter_duas_vezes_grava_uma(self):
        self.preparar(); p = self.page; p.evaluate(LENTO, 200)
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '48,90')
        p.press('#lanc-valor', 'Enter'); p.press('#lanc-valor', 'Enter'); self.fechou()
        self.assertEqual(len(self.db('transactions')), 1)

    def test_resposta_perdida_e_salvar_de_novo_nao_duplica(self):
        self.preparar(); p = self.page
        p.evaluate("""() => { const s = window.__TEST_STORE__, f = s.insert.bind(s); let n = 0;
          s.insert = async (...a) => { const r = await f(...a); if (!n++) throw new Error('Sem conexão com o banco.'); return r; }; }""")
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '300'); p.click('[data-pag="credito"]'); p.select_option('#lanc-parcelas', '3')
        p.click('#lanc-salvar'); p.wait_for_selector('#aviso.erro-aviso'); self.assertTrue(p.is_visible('#lanc-salvar'))
        p.click('#lanc-salvar'); self.fechou()
        self.assertEqual(len(self.db('transactions')), 3)

    def test_toque_duplo_em_nova_tag(self):
        self.preparar(); self.go('tags'); p = self.page; p.evaluate(LENTO, 150)
        p.click('#tag-nova'); p.fill('#tag-nome', 'Pets'); p.dblclick('#tag-salvar'); self.fechou()
        self.assertEqual(len(self.db('tags')), 1)

    # ---- abater combinado ----
    def test_abater_nao_passa_do_gasto_e_guarda_o_resto(self):
        self.preparar([tx('jantar', 20000, '2026-11-01', minha_parte_cents=10000, reembolso_combinado_cents=10000)]); p = self.page
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '30'); p.wait_for_selector('#campo-abater:not([hidden])')
        p.check('#abater-lista input'); p.click('#lanc-salvar'); self.fechou()
        self.assertEqual([t['amount_cents'] for t in self.db('transactions') if t.get('reembolso_de')], [-3000])
        self.assertEqual(self.linha('jantar')['reembolso_combinado_cents'], 7000)

    def test_remover_combinado_e_cupom_na_edicao(self):
        self.preparar([tx('jogo', 10000, '2026-11-01', minha_parte_cents=5000, reembolso_cupom_cents=2000, reembolso_cupom_data='2026-11-01', reembolso_combinado_cents=1000)]); p = self.page
        p.click('.item .editar'); p.click('[data-limpar-campo="reembolso_cupom_cents"]'); self.fechou()
        self.assertIsNone(self.linha('jogo')['reembolso_cupom_cents']); self.assertIsNone(self.linha('jogo')['reembolso_cupom_data'])
        p.click('.item .editar'); p.click('[data-limpar-campo="reembolso_combinado_cents"]'); self.fechou()
        self.assertIsNone(self.linha('jogo')['reembolso_combinado_cents'])

    # ---- editar ----
    def test_mudar_a_tag_da_compra_leva_a_devolucao(self):
        self.preparar([tx('show', 40000, '2026-11-01', 'A', minha_parte_cents=20000), tx('dev', -20000, '2026-11-02', 'A', reembolso_de='show')], [('A', 'Lazer'), ('B', 'Casa')])
        p = self.page; p.click('.item:has(.desc:text-is("show")) .editar'); p.select_option('#lanc-tag', 'B'); p.click('#lanc-salvar'); self.fechou()
        self.assertEqual(self.linha('dev')['tag_id'], 'B')

    def test_compra_com_devolucao_nao_muda_de_tipo(self):
        self.preparar([tx('show', 40000, '2026-11-01'), tx('dev', -20000, '2026-11-02', reembolso_de='show')])
        p = self.page; p.click('.item:has(.desc:text-is("show")) .editar'); p.click('#modal [data-tipo="receita"]'); p.click('#lanc-salvar')
        self.assertIn('devoluções ligadas', self.t('#lanc-erro'))

    def parcelas(self): return [tx(f'p{i}', 10000, '2026-10-20', payment='credito', competence_date=f'2026-{10+i}-10', installment_group='g', installment_n=i, installment_total=2) for i in (1, 2)]

    def test_parcela_nao_oferece_tipo_nem_pagamento(self):
        self.preparar(self.parcelas()); self.page.click('.item .editar')
        self.assertTrue(self.page.is_hidden('#modal [data-pag="pix"]')); self.assertTrue(self.page.is_hidden('#modal [data-tipo="receita"]'))
        self.page.click('#lanc-salvar'); self.fechou()
        self.assertEqual([self.linha(x)['competence_date'] for x in ('p1', 'p2')], ['2026-11-10', '2026-12-10'])

    def test_dividir_todas_as_parcelas_grava(self):
        self.preparar(self.parcelas()); p = self.page; p.click('.item .editar'); p.select_option('#lanc-escopo', 'todas')
        self.mais(); p.check('#lanc-dividido'); p.fill('#lanc-minha', '40'); p.click('#lanc-salvar'); self.fechou()
        self.assertEqual([self.linha(x)['minha_parte_cents'] for x in ('p1', 'p2')], [4000, 4000])

    # ---- excluir e desfazer ----
    def test_desfazer_traz_a_compra_e_a_devolucao(self):
        self.preparar([tx('show', 40000, '2026-11-01'), tx('dev', -20000, '2026-11-02', reembolso_de='show')]); p = self.page
        antes = sorted(self.db('transactions'), key=lambda t: t['id'])
        p.click('.item:has(.desc:text-is("show")) .editar'); p.click('#lanc-excluir'); self.fechou()
        self.assertEqual(self.db('transactions'), [])
        p.click('#aviso button'); p.wait_for_selector('.item'); self.pronto()
        self.assertEqual(sorted(self.db('transactions'), key=lambda t: t['id']), antes)

    def test_desfazer_todas_as_parcelas(self):
        self.preparar(self.parcelas()); p = self.page; p.click('.item .editar'); p.click('#lanc-excluir'); p.click('#excluir-todas'); self.fechou()
        self.assertEqual(self.db('transactions'), []); p.click('#aviso button'); p.wait_for_selector('.item'); self.pronto()
        self.assertEqual(len(self.db('transactions')), 2)

    # ---- rede, navegação e telas ----
    def test_falha_de_rede_mostra_erro_e_nao_saldo_errado(self):
        self.preparar([tx('sal', 500000, '2026-10-05', kind='receita')]); p = self.page
        p.evaluate("() => { const s = window.__TEST_STORE__; window.__list = s.list; s.list = async () => { throw new Error('Sem conexão com o banco.'); }; }")
        p.click('#mes-seguinte'); p.wait_for_selector('.tentar-de-novo')
        self.assertIn('Sem conexão', self.t('#tela-mes')); self.assertNotIn('R$', self.t('#tela-mes'))
        p.evaluate("() => { window.__TEST_STORE__.list = window.__list; }"); p.click('.tentar-de-novo'); p.wait_for_selector('#resumo-hoje')
        self.assertIn('R$ 5.000,00', self.t('#resumo-hoje'))

    def test_trocar_de_mes_rapido_fica_no_ultimo(self):
        self.preparar([tx('Dez', 100, '2026-12-05'), tx('Jan', 200, '2027-01-05')]); p = self.page
        p.evaluate("""() => { const s = window.__TEST_STORE__, f = s.list.bind(s); let n = 0;
          s.list = async (...a) => { const espera = n++ < 4 ? 500 : 20; await new Promise((r) => setTimeout(r, espera)); return f(...a); }; }""")
        p.click('#mes-seguinte'); p.click('#mes-seguinte'); p.wait_for_timeout(1300)
        self.assertIn('Janeiro 2027', self.t('#mes-titulo')); self.assertIn('Jan', self.t('#lista-mes')); self.assertNotIn('Dez', self.t('#lista-mes'))

    def test_digitar_dois_limites_seguidos(self):
        self.preparar(tags=[('A', 'Casa'), ('B', 'Lazer')]); self.go('orcamento'); p = self.page; p.evaluate(LENTO, 150)
        campo = lambda t: f'.orc-linha[data-tag="{t}"] .orc-limite'
        p.click(campo('A')); p.keyboard.type('50000'); p.click(campo('B'))
        for d in '30000': p.keyboard.type(d); p.wait_for_timeout(130)
        p.keyboard.press('Enter'); p.wait_for_timeout(900); self.pronto()
        self.assertEqual(sorted((b['tag_id'], b['monthly_cents']) for b in self.db('budgets')), [('A', 50000), ('B', 30000)])
        self.assertIn('R$ 800,00', self.t('#orc-planejado'))

    def test_app_aberto_na_virada_do_mes(self):
        self.preparar(); p = self.page
        p.evaluate("""() => { const T = new Date('2026-12-01T09:00:00-03:00').getTime(), D = Date;
          globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
          document.dispatchEvent(new Event('visibilitychange')); }"""); self.pronto()
        self.assertIn('Dezembro 2026', self.t('#mes-titulo'))
        p.click('#novo-lancamento'); self.assertEqual(p.input_value('#lanc-data'), '2026-12-01')

    def test_sair_limpa_os_dados_da_pagina(self):
        self.preparar([tx('segredo', 100, '2026-11-01')]); p = self.page
        p.click('#menu-botao'); p.click('#menu-sair'); p.wait_for_selector('#tela-login', state='visible')
        self.assertNotIn('segredo', p.inner_html('main')); self.assertEqual(p.evaluate('mesDados.todos.length'), 0)

    # ---- janela ----
    def test_tocar_fora_pergunta_so_se_preencheu(self):
        self.preparar(); p = self.page
        p.evaluate("() => { window.__perguntas = 0; window.confirm = () => { window.__perguntas++; return window.__resposta; }; window.__resposta = false; }")
        fora = lambda: p.mouse.click(195, 8)
        p.click('#novo-lancamento'); fora(); self.fechou(); self.assertEqual(p.evaluate('__perguntas'), 0)
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '10'); fora(); self.assertTrue(p.is_visible('#lanc-valor')); self.assertEqual(p.evaluate('__perguntas'), 1)
        p.evaluate('__resposta = true'); fora(); self.fechou()

    def test_voltar_do_celular_fecha_a_janela(self):
        self.preparar(); p = self.page
        for _ in range(2):
            p.click('#novo-lancamento'); p.evaluate('history.back()'); p.wait_for_selector('#modal-fundo', state='hidden')
        self.assertTrue(p.is_visible('#tela-mes')); self.assertIn('Novembro', self.t('#mes-titulo'))

    def test_foco_nao_sai_da_janela(self):
        self.preparar(); p = self.page; p.click('#novo-lancamento')
        for _ in range(30): p.keyboard.press('Tab')
        self.assertTrue(p.evaluate("document.querySelector('#modal').contains(document.activeElement)"))

    def test_data_fica_fora_do_mais_opcoes(self):
        self.preparar(); p = self.page; p.click('#novo-lancamento')
        self.assertTrue(p.is_visible('#lanc-data ~ .data-btn')); self.assertTrue(p.is_hidden('#lanc-extra'))
        self.assertNotIn('hoje', self.t('#lanc-mais').lower())
        p.click('#modal [data-tipo="receita"]'); self.assertTrue(p.is_hidden('#lanc-mais'))

    # ---- lista, ocultar, crédito ----
    def test_ocultar_esconde_tambem_o_que_falta_voltar(self):
        self.preparar([tx('Jogo', 10000, '2026-11-01', minha_parte_cents=2500), tx('dev', -1000, '2026-11-01', reembolso_de='Jogo')])
        solto = """(sel) => { const c = document.querySelector(sel).cloneNode(true); c.querySelectorAll('.num').forEach((n) => n.remove()); return /R\\$/.test(c.textContent); }"""
        self.assertFalse(self.page.evaluate(solto, '#lista-mes'))
        self.go('reembolsos'); self.assertFalse(self.page.evaluate(solto, '#tela-reembolsos'))

    def test_fatura_junta_as_compras_e_soma(self):
        c = dict(payment='credito', competence_date='2026-11-10')
        self.preparar([tx('a', 1000, '2026-10-20', **c), tx('b', 2500, '2026-10-25', **c), tx('pixdia10', 700, '2026-11-10')])
        g = self.page.locator('.dia').filter(has_text='Fatura do cartão'); self.assertEqual(g.count(), 1)
        self.assertEqual(g.locator('.item').count(), 2); self.assertIn('R$ 35,00', g.locator('.dia-topo').inner_text().replace('\xa0', ' '))

    def test_credito_avisa_o_mes_e_leva_ate_la(self):
        self.preparar(); p = self.page; p.click('#novo-lancamento'); p.fill('#lanc-valor', '10'); p.click('[data-pag="credito"]'); p.click('#lanc-salvar'); self.fechou()
        self.assertIn('Salvo em dezembro (10/12)', self.t('#aviso')); p.click('#aviso button'); self.pronto()
        self.assertIn('Dezembro 2026', self.t('#mes-titulo'))

    # ---- backup e CSV ----
    def test_backup_com_devolucao_antes_da_compra_e_dados_antigos(self):
        self.preparar(tags=[('A', 'Lazer')])
        self.importar(dict(transactions=[tx('0dev', -500, '2026-11-02', reembolso_de='z'), dict(tx('z', 1000, '2026-11-01'), recurrence_id='r1', competence_month='2026-11-01')],
            recurrences=[dict(id='r1', owner_id='u1')], goals=[dict(id='g', owner_id='u1')], budgets=[dict(id='b', owner_id='u1', tag_id='A', monthly_cents=100)],
            frases=[dict(id='f', owner_id='u1', texto='Oi', autor='')], lembrete_config=[dict(owner_id='u1', ativo=True)]))
        self.assertEqual(len(self.db('transactions')), 2); self.assertNotIn('recurrence_id', self.linha('z'))
        self.assertEqual((len(self.db('budgets')), len(self.db('frases')), len(self.db('lembrete_config'))), (1, 1, 1))

    def test_csv_nao_vira_formula(self):
        self.preparar([tx('x', -100, '2026-11-01', description='=1+1')]); self.go('config')
        with self.page.expect_download() as d: self.page.click('#exportar-csv')
        self.assertIn(";-1,00;'=1+1;", pathlib.Path(d.value.path()).read_text(encoding='utf-8-sig'))


class AvaliacaoDe2312(Base):
    """Erros da avaliação de 23/12 à tarde."""

    def salvar_corrigido(self, parcelas):
        self.preparar(); p = self.page
        p.evaluate("""() => { const s = window.__TEST_STORE__, f = s.insert.bind(s); let n = 0;
          s.insert = async (...a) => { const r = await f(...a); if (!n++) throw new Error('Sem conexão com o banco.'); return r; }; }""")
        p.click('#novo-lancamento'); p.fill('#lanc-valor', '10'); p.click('#lanc-salvar'); p.wait_for_selector('#aviso.erro-aviso')
        p.fill('#lanc-valor', '27'); p.click('[data-pag="credito"]'); p.select_option('#lanc-parcelas', parcelas); p.click('#lanc-salvar'); self.fechou()
        return [t['amount_cents'] for t in self.db('transactions')]

    def test_salvar_de_novo_vale_o_valor_corrigido(self): self.assertEqual(self.salvar_corrigido('1'), [2700])

    def test_salvar_de_novo_agora_parcelado(self): self.assertEqual(self.salvar_corrigido('3'), [900] * 3)

    def test_importar_com_limite_recriado(self):
        self.preparar(tags=[('A', 'Casa')], limites=[dict(id='novo', owner_id='u1', tag_id='A', monthly_cents=500)])
        self.importar(dict(budgets=[dict(id='velho', owner_id='u1', tag_id='A', monthly_cents=400)], frases=[dict(id='f', owner_id='u1', texto='Oi', autor='')]))
        self.assertEqual([b['monthly_cents'] for b in self.db('budgets')], [500]); self.assertEqual(len(self.db('frases')), 1)

    def test_biblioteca_que_nao_carrega_mostra_aviso(self):
        p = self.page; p.route('**/lib/supabase*', lambda r: r.abort())
        p.add_init_script("Object.defineProperty(window, '__TEST_STORE__', { get() { return undefined; }, set() {}, configurable: true })")
        self.open(); p.wait_for_selector('#sem-conexao-tentar', state='visible'); self.assertIn('não carregou', self.t('#sem-conexao'))

    def test_sem_internet_com_login_guardado_nao_pede_senha(self):
        p = self.page
        p.add_init_script("""{ let real; Object.defineProperty(window, '__TEST_STORE__', { configurable: true, get() { return real; },
          set(v) { v.restoreSession = async () => { throw new Error('Sem internet para abrir a sua conta.'); }; real = v; } }); }""")
        self.open(); p.wait_for_selector('#sem-conexao-tentar', state='visible'); self.assertTrue(p.is_hidden('#tela-login'))

    def test_salvar_limite_nao_puxa_de_volta(self):
        self.preparar(tags=[('A', 'Casa')]); self.go('orcamento'); p = self.page; p.evaluate(LENTO, 200)
        p.fill('.orc-limite', '500,00'); p.click('#barra-nav [data-tela="mes"]'); p.wait_for_timeout(1500)
        self.assertEqual(self.t('#cabecalho-titulo'), 'Mês'); self.assertEqual(self.db('budgets')[0]['monthly_cents'], 50000)

    def test_editar_todas_mantem_as_faturas_do_dia_31(self):
        ds = ['2026-10-31', '2026-11-30', '2026-12-31']
        self.preparar([tx(f'p{i}', 1000, '2026-10-05', payment='credito', competence_date=d, installment_group='g', installment_n=i + 1, installment_total=3) for i, d in enumerate(ds)])
        p = self.page; p.click('.item .editar'); p.fill('#lanc-desc', 'TV'); p.select_option('#lanc-escopo', 'todas'); p.click('#lanc-salvar'); self.fechou()
        self.assertEqual([t['competence_date'] for t in self.db('transactions')], ds)
        self.assertEqual({t['description'] for t in self.db('transactions')}, {'TV'})

    def test_graficos_acompanham_o_mes_novo(self):
        self.preparar(); p = self.page; self.go('dashboards'); p.select_option('#f-comp-formato', 'linhas'); self.pronto()
        p.evaluate("""() => { const T = new Date('2027-01-05T09:00:00-03:00').getTime(), D = Date;
          globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
          document.dispatchEvent(new Event('visibilitychange')); }"""); self.pronto()
        self.assertEqual((p.input_value('#f-tag-mes'), p.input_value('#f-tag-ano'), p.input_value('#f-comp-formato')), ('1', '2027', 'linhas'))

    def test_aparelho_nao_passa_para_outra_conta_sozinho(self):
        self.login(); p = self.page; self.go('config'); p.click('#lembrete-ativar-aparelho'); p.wait_for_selector('#lembrete-aparelho:has-text("Este aparelho recebe")')
        p.click('#menu-botao'); p.click('#menu-sair'); p.fill('#login-email', 'ela@x.com'); p.fill('#login-senha', 'senha456'); p.click('#login-entrar')
        p.wait_for_selector('#tela-mes', state='visible'); self.pronto(); p.wait_for_timeout(300)
        self.assertEqual([i['owner_id'] for i in self.db('push_inscricoes')], ['u1'])
        self.go('config'); p.click('#lembrete-ativar-aparelho'); p.wait_for_selector('#lembrete-aparelho:has-text("Este aparelho recebe")')
        self.assertEqual([i['owner_id'] for i in self.db('push_inscricoes')], ['u2'])

    def test_enviar_teste_pelo_icone_manda_um(self):
        self.login(); p = self.page; self.seed('push_inscricoes', [dict(owner_id='u1', endpoint='x')]); self.go('config')
        p.evaluate("""() => { window.__n = 0; const s = window.__TEST_STORE__; s.invokeFunction = async () => { window.__n++; await new Promise((r) => setTimeout(r, 200)); return { enviados: 1 }; };
          const i = document.querySelector('#lembrete-testar i'); i.click(); i.click(); }"""); p.wait_for_timeout(400)
        self.assertEqual(p.evaluate('__n'), 1)

    def test_fechar_antes_de_a_lista_carregar(self):
        self.preparar(); p = self.page; p.evaluate(LENTO, 200); p.click('#novo-lancamento'); p.click('#lanc-fechar'); p.wait_for_timeout(500)  # tearDown confere os erros
