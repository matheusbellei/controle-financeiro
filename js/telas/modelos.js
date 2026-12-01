// Modelos: de semana (a semana mostrada) e de dia (um dia salvo e aplicado em qualquer data), com aviso do que sai.
import { criar } from './bloco.js';
import { abrirJanela } from './janela.js';
import { hojeDoApp } from './hoje-do-app.js';
import { itensDoModelo, itensDoDia, planoDeAplicacao, textoDaContagem } from '../regras/modelos.js';
import { somaDias, rotuloSemana, DIAS_CURTOS, diaDaSemana } from '../regras/datas.js';

const mesmoNome = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const dataCurta = (d) => `${DIAS_CURTOS[diaDaSemana(d) - 1]} ${d.slice(8)}/${d.slice(5, 7)}`;
// Dia por extenso para o seletor: "Sábado, 28 de novembro".
const dataLonga = (d) => {
  const texto = new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
const ehDia = (m) => m.tipo === 'dia';

// Fixas só entram se a opção das Configurações estiver ligada; quando ficariam de fora, pergunta em vez de salvar em silêncio.
// Devolve os itens a salvar, ou null se o usuário desistir.
function itensParaSalvar(sem, com) {
  if (!com.length) return { erro: 'Não há blocos para salvar.' };
  if (!sem.length) {
    if (!window.confirm('Só há compromissos fixos aqui, e a opção de modelos não os inclui. Salvar o modelo com eles?')) return null;
    return { itens: com };
  }
  if (com.length > sem.length && !window.confirm(`${com.length - sem.length} compromisso(s) fixo(s) ficam de fora do modelo. Salvar assim mesmo?`)) return null;
  return { itens: sem };
}

// Dias da semana de `segunda`; os que já passaram ficam desativados e o padrão é hoje (ou o primeiro dia que ainda vale).
function preencherDias(sel, segunda, hoje) {
  sel.replaceChildren();
  for (let i = 0; i < 7; i += 1) {
    const d = somaDias(segunda, i);
    const o = criar('option', { value: d });
    o.textContent = d < hoje ? `${dataLonga(d)} (já passou)` : d === hoje ? `${dataLonga(d)} (hoje)` : dataLonga(d);
    o.disabled = d < hoje;
    sel.append(o);
  }
  const padrao = [...sel.options].find((o) => !o.disabled);
  if (padrao) sel.value = padrao.value;
  sel.disabled = !padrao;
}
function seletorDeDia({ segunda, hoje, id, rotulo }) {
  const sel = criar('select', { id, 'aria-label': rotulo });
  preencherDias(sel, segunda, hoje);
  return sel;
}

export function abrirModelos({ estado, segunda }) {
  const fim = somaDias(segunda, 6);
  const rotulo = rotuloSemana([segunda, fim]);
  const hoje = hojeDoApp(estado);
  const semanaPassou = fim < hoje;
  const nome = criar('input', { id: 'modelo-nome', type: 'text', maxlength: '60', placeholder: 'Semana de prova', autocomplete: 'off', 'aria-label': 'Nome do modelo de semana' });
  const salvar = criar('button', { type: 'button', class: 'btn btn-principal', id: 'modelo-salvar', texto: 'Salvar semana' });
  const diaSel = criar('select', { id: 'modelo-dia-escolha', 'aria-label': 'Dia a salvar' },
    ...Array.from({ length: 7 }, (_, i) => { const d = somaDias(segunda, i); const o = criar('option', { value: d }); o.textContent = dataLonga(d); return o; }));
  const nomeDia = criar('input', { id: 'modelo-dia-nome', type: 'text', maxlength: '60', placeholder: 'Dia de prova', autocomplete: 'off', 'aria-label': 'Nome do modelo de dia' });
  const salvarDia = criar('button', { type: 'button', class: 'btn btn-principal', id: 'modelo-dia-salvar', texto: 'Salvar dia' });
  const limparDiaSel = seletorDeDia({ segunda, hoje, id: 'limpar-dia-escolha', rotulo: 'Dia a limpar' });
  const limparDia = criar('button', { type: 'button', class: 'btn', id: 'limpar-dia', texto: 'Limpar dia' });
  const limparSemana = criar('button', { type: 'button', class: 'btn', id: 'limpar-semana', texto: 'Limpar semana' });
  // Semana a limpar: da que está na tela, 4 semanas para trás e 12 para a frente. Trocar a semana troca os dias do seletor acima.
  const limparSemanaSel = criar('select', { id: 'limpar-semana-escolha', 'aria-label': 'Semana a limpar' });
  for (let i = -4; i <= 12; i += 1) {
    const seg = somaDias(segunda, i * 7);
    const o = criar('option', { value: seg });
    const passou = somaDias(seg, 6) < hoje;
    o.textContent = `${rotuloSemana([seg, somaDias(seg, 6)])}${seg <= hoje && hoje <= somaDias(seg, 6) ? ' (esta semana)' : passou ? ' (já passou)' : ''}`;
    o.disabled = passou;
    limparSemanaSel.append(o);
  }
  limparSemanaSel.value = segunda;
  if (limparSemanaSel.selectedOptions[0]?.disabled) limparSemanaSel.value = [...limparSemanaSel.options].find((o) => !o.disabled)?.value ?? segunda;
  const atualizarLimpeza = () => {
    preencherDias(limparDiaSel, limparSemanaSel.value, hoje);
    limparDia.disabled = limparDiaSel.disabled;
    limparSemana.disabled = limparSemanaSel.selectedOptions[0]?.disabled ?? false;
  };
  preencherDias(limparDiaSel, limparSemanaSel.value, hoje);
  limparDia.disabled = limparDiaSel.disabled;
  limparSemana.disabled = limparSemanaSel.selectedOptions[0]?.disabled ?? false;
  limparSemanaSel.addEventListener('change', atualizarLimpeza);
  const erro = criar('div', { class: 'erro', id: 'modelo-erro', role: 'alert' });
  const lista = criar('div', { class: 'modelos-lista' });
  let aba = estado.dados.modelos.some(ehDia) || !estado.dados.modelos.length ? 'dia' : 'semana';
  const botaoAba = (id, texto) => criar('button', { type: 'button', class: 'modelo-aba', id: `modelos-aba-${id}`, role: 'tab', 'data-aba': id }, texto);
  const abaDia = botaoAba('dia', 'Dias');
  const abaSemana = botaoAba('semana', 'Semanas');
  const abas = criar('div', { class: 'modelo-abas', role: 'tablist', 'aria-label': 'Tipo de modelo' }, abaDia, abaSemana);
  const marcarAbas = () => [abaDia, abaSemana].forEach((b) => {
    const ativa = b.dataset.aba === aba;
    b.classList.toggle('ativa', ativa); b.setAttribute('aria-selected', String(ativa));
    const n = estado.dados.modelos.filter((m) => ehDia(m) === (b.dataset.aba === 'dia')).length;
    b.textContent = `${b.dataset.aba === 'dia' ? 'Dias' : 'Semanas'} (${n})`;
  });
  [abaDia, abaSemana].forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba; desenharLista(); }));
  const secao = (titulo, ajuda, ...filhos) => criar('section', { class: 'org-secao' },
    criar('h3', { texto: titulo }), ...(ajuda ? [criar('p', { class: 'suave org-ajuda', texto: ajuda })] : []), ...filhos);
  const { janela, fechar } = abrirJanela('modelos-janela', 'Organizar',
    secao('Limpar', 'Tira os blocos planejados e os compromissos fixos. Dias que já passaram não mudam.',
      criar('div', { class: 'org-linha' }, limparDiaSel, limparDia),
      criar('div', { class: 'org-linha' }, limparSemanaSel, limparSemana)),
    secao('Salvar esta semana como modelo', `Guarda os blocos de ${rotulo} para repetir depois.`,
      criar('div', { class: 'org-linha' }, nome, salvar)),
    secao('Salvar um dia como modelo', 'Guarda os blocos de um dia para colocar em qualquer data.',
      criar('div', { class: 'modelo-dia-form' }, diaSel, nomeDia, salvarDia)),
    erro,
    secao('Seus modelos', null, abas, lista));

  limparDia.addEventListener('click', () => { fechar(); abrirAviso({ estado, segunda: limparDiaSel.value, fim: limparDiaSel.value, dia: true }); });
  limparSemana.addEventListener('click', () => { const seg = limparSemanaSel.value; fechar(); abrirAviso({ estado, segunda: seg, fim: somaDias(seg, 6) }); });

  function desenharLista() {
    marcarAbas();
    const modelos = estado.dados.modelos.filter((m) => ehDia(m) === (aba === 'dia')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    lista.replaceChildren(...(modelos.length ? modelos.map((m) => {
      const n = (m.blocos || []).length;
      const dia = ehDia(m);
      const data = seletorDeDia({ segunda, hoje, id: `modelo-data-${m.id}`, rotulo: `Dia em que ${m.nome} entra` });
      data.classList.add('modelo-data');
      const aplicar = criar('button', { type: 'button', class: 'btn btn-mini modelo-aplicar', texto: dia ? 'Substituir o dia' : 'Substituir a semana' });
      if (dia ? data.disabled : semanaPassou) aplicar.disabled = true;
      const excluir = criar('button', { type: 'button', class: 'btn-icone modelo-excluir', 'aria-label': `Excluir ${m.nome}` }, criar('i', { class: 'ti ti-trash', 'aria-hidden': 'true' }));
      aplicar.addEventListener('click', () => {
        fechar();
        if (dia) abrirAviso({ estado, segunda: data.value, fim: data.value, modelo: m, dia: true });
        else abrirAviso({ estado, segunda, fim, modelo: m });
      });
      excluir.addEventListener('click', async () => {
        if (!window.confirm(`Excluir o modelo "${m.nome}"?`)) return;
        try { await estado.excluir('modelos', m.id); desenharLista(); } catch (err) { erro.textContent = err.message || 'Não foi possível excluir.'; }
      });
      return criar('div', { class: 'modelo-item', 'data-modelo': m.id },
        criar('div', { class: 'modelo-topo' },
          criar('div', { class: 'modelo-info' }, criar('b', { texto: m.nome }),
            criar('span', { class: 'suave', texto: `${dia ? 'Dia' : 'Semana'} · ${n} ${n === 1 ? 'bloco' : 'blocos'}` })),
          excluir),
        criar('div', { class: 'org-linha' }, ...(dia ? [data] : []), aplicar));
    }) : [criar('p', { class: 'suave', texto: aba === 'dia' ? 'Nenhum modelo de dia ainda. Salve um dia acima.' : 'Nenhum modelo de semana ainda. Salve uma semana acima.' })]));
  }
  desenharLista();

  let ocupado = false;
  async function gravar(nomeTexto, itens, tipo) {
    const existente = estado.dados.modelos.find((m) => mesmoNome(m.nome, nomeTexto));
    if (existente && !window.confirm('Já existe um modelo com esse nome. Substituir?')) return false;
    if (existente) await estado.alterar('modelos', existente.id, { blocos: itens, tipo, atualizado_em: new Date().toISOString() });
    else await estado.criar('modelos', { nome: nomeTexto, blocos: itens, tipo });
    aba = tipo === 'dia' ? 'dia' : 'semana';
    desenharLista();
    return true;
  }
  const falhou = (err) => {
    // Outro aparelho salvou o mesmo nome agora há pouco.
    erro.textContent = /registro igual/.test(err.message || '') ? 'Já existe um modelo com esse nome.' : err.message || 'Não foi possível salvar o modelo.';
  };

  salvar.addEventListener('click', async () => {
    if (ocupado) return;
    const texto = nome.value.trim();
    if (!texto) { erro.textContent = 'Dê um nome ao modelo.'; return; }
    const escolha = itensParaSalvar(itensDoModelo(estado.dados, segunda, false, fim), itensDoModelo(estado.dados, segunda, true, fim));
    if (!escolha) return;
    if (escolha.erro) { erro.textContent = 'Esta semana não tem blocos para salvar.'; return; }
    ocupado = true; erro.textContent = '';
    try { if (await gravar(texto, escolha.itens, 'semana')) nome.value = ''; } catch (err) { falhou(err); } finally { ocupado = false; }
  });

  salvarDia.addEventListener('click', async () => {
    if (ocupado) return;
    const texto = nomeDia.value.trim();
    if (!texto) { erro.textContent = 'Dê um nome ao modelo de dia.'; return; }
    const dia = diaSel.value;
    const escolha = itensParaSalvar(itensDoDia(estado.dados, dia, false), itensDoDia(estado.dados, dia, true));
    if (!escolha) return;
    if (escolha.erro) { erro.textContent = `${dataCurta(dia)} não tem blocos para salvar.`; return; }
    ocupado = true; erro.textContent = '';
    try { if (await gravar(texto, escolha.itens, 'dia')) nomeDia.value = ''; } catch (err) { falhou(err); } finally { ocupado = false; }
  });
  return janela;
}

function abrirAviso({ estado, segunda, fim, modelo = null, dia = false }) {
  const hoje = hojeDoApp(estado);
  const caixa = (id, texto) => {
    const c = criar('input', { type: 'checkbox', id });
    c.checked = true;
    return [c, criar('label', { class: 'campo-check', for: id }, c, criar('span', { texto }))];
  };
  const [cumpridos, lCumpridos] = caixa('modelo-manter-cumpridos', 'Manter os blocos marcados como cumpridos');
  const [naoFeitos, lNaoFeitos] = caixa('modelo-manter-nao-feitos', 'Manter os blocos marcados como não feitos');
  const contagem = criar('p', { id: 'modelo-contagem', class: 'modelo-contagem' });
  const erro = criar('div', { class: 'erro', id: 'modelo-aviso-erro', role: 'alert' });
  const confirmar = criar('button', { type: 'button', class: 'btn btn-principal', id: 'modelo-confirmar', texto: modelo ? (dia ? 'Substituir o dia' : 'Substituir a semana') : (dia ? 'Limpar dia' : 'Limpar semana') });
  const cancelar = criar('button', { type: 'button', class: 'btn', id: 'modelo-cancelar', texto: 'Cancelar' });
  const quando = dia ? dataCurta(segunda) : rotuloSemana([segunda, fim]);
  const passado = segunda < hoje ? criar('p', { class: 'suave', texto: 'Os dias que já passaram não mudam.' }) : '';
  const titulo = modelo ? `Aplicar "${modelo.nome}" em ${quando}?` : `Limpar ${quando}?`;
  const explicacao = modelo
    ? (dia ? 'Os blocos planejados deste dia serão substituídos pelos do modelo.' : 'Os blocos planejados desta semana serão substituídos pelos do modelo.')
    : (dia ? 'Os blocos planejados deste dia serão removidos.' : 'Os blocos planejados desta semana serão removidos.');
  const { fechar } = abrirJanela('modelo-aviso', titulo,
    criar('p', { texto: explicacao }), passado,
    lCumpridos, lNaoFeitos, contagem, erro, criar('div', { class: 'linha-botoes' }, confirmar, cancelar));

  const plano = () => planoDeAplicacao({ itens: modelo ? modelo.blocos || [] : [], dados: estado.dados, segunda, fim, hoje,
    manterCumpridos: cumpridos.checked, manterNaoFeitos: naoFeitos.checked, limparFixas: !modelo });
  const contar = () => { contagem.textContent = textoDaContagem(plano().contagem); };
  cumpridos.addEventListener('change', contar);
  naoFeitos.addEventListener('change', contar);
  contar();
  cancelar.addEventListener('click', fechar);

  let ocupado = false;
  confirmar.addEventListener('click', async () => {
    if (ocupado) return;
    ocupado = true; confirmar.disabled = true; erro.textContent = '';
    const { remover, criar: novos } = plano();
    try {
      await estado.trocarBlocos(remover, novos);
      fechar();
    } catch (err) {
      erro.textContent = err.message || (modelo ? 'Não foi possível aplicar o modelo.' : 'Não foi possível limpar.');
      try { await estado.carregar(); } catch { /* a mensagem já está na tela */ }
    } finally { ocupado = false; confirmar.disabled = false; }
  });
}
