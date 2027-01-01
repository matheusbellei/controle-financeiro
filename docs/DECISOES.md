# Decisões tomadas durante a construção

Decisões que o Claude tomou por conta própria. Cada item traz o que acontece se a decisão estiver errada.

## Regras de dinheiro
- **Recorrente no crédito:** ao abrir o mês M, é lançada a compra do mês anterior, que conta no dia 10 de M. *Se errado:* o primeiro mês de um recorrente no crédito só aparece no mês seguinte ao início.
- **Recorrentes só até o mês atual:** abrir um mês futuro não gera recorrentes. Isso evita inflar os totais do ano. *Se errado:* para ver o salário de dezembro, é preciso esperar dezembro (no crédito, um mês antes).
- **Recorrente já lançado no mês não é criado de novo**, mesmo que o dia tenha sido editado.
- **Excluir um lançamento de recorrente** oferece "Pular este mês": o valor vai a zero e a descrição ganha "(pulado)". *Se errado:* fica uma linha de R$ 0,00 na lista.
- **Estorno** é um gasto negativo na mesma tag, sempre em 1x (não pode ser parcelado).
- **Editar parcela:**
  - "Só esta" muda valor, descrição e tag, mas não a data.
  - "Todas" recalcula as datas de todas as parcelas e só troca o valor se ele mudou.
  - *Se errado:* não dá para mudar a data de uma única parcela.
- **Gasto sem tag** aparece como "Sem tag" nos gráficos.
- **Valores digitados:** "48,90" e "48.90" valem R$ 48,90. "1.234" vale R$ 1.234,00.

## Ajustes de 03/11
- **Doação** é um tipo próprio: tem forma de pagamento (crédito vai para o dia 10), não entra no gasto por tag nem no orçamento, e sai do saldo livre.
- **Nomes** aparecem só pelo primeiro nome, tirado do nome cadastrado ou do e-mail.
- **Subtags** ganharam uma tela própria no menu; o formulário de tag não fala mais de subtag.
- **Eixos dos gráficos** vão de R$ 300 em R$ 300 (até R$ 1.800). Acima disso, o passo cresce (R$ 600, R$ 1.500, R$ 3.000, R$ 6.000…), com no máximo 6 linhas.
- **Comparativo entre anos** tem os anos no eixo: o mês escolhido em cada ano, ou o ano inteiro.
- **Gasto por tag** mostra todas as tags ativas, mesmo com R$ 0.
- **Visão da outra pessoa é só consulta:** sem "Novo lançamento" e sem "Nova meta" (vale para os dois logins). No "Juntos", o que você cria fica no seu nome.
- **Chave pública** já vem no `index.html`.

## Ajustes de 03/11 (2)
- **Data da fatura:** no crédito, o campo "Cai na fatura do cartão em" já vem com o dia 10 do mês seguinte e acompanha a data da compra até você mudar. Parcelado: a 1ª parcela cai na data escolhida e as outras no mesmo dia dos meses seguintes. A fatura não pode ser antes da compra. Recorrentes no crédito continuam no dia 10.
- **Cores e ícones:** 58 cores, mais "Outra cor" livre, e 217 ícones em 10 grupos, iguais para tags e subtags.
- **Dashboards:** o filtro de período do topo saiu. Cada gráfico tem os próprios filtros (período, mês, ano, medida, anos comparados, formato), que ficam salvos neste navegador e não mudam a tela Mês. O filtro Eu / Denise / Juntos continua no topo, valendo para todos.

## Ajustes de 05/11
- **Cada um vê só o seu:** saiu o filtro Eu / Denise / Juntos de todas as telas. Mês, Ano, Dashboards, Metas, Recorrentes, backup e CSV mostram só os dados de quem está logado. Tags e subtags continuam compartilhadas. No banco, a leitura entre os dois ainda é permitida (só a tela esconde).
- **Tag em dois passos:** no lançamento e no recorrente, escolhe-se a tag e depois a subtag (opcional). Saiu a lista "Mais usadas".
- **Filtro da lista do Mês:** só tags; ao escolher uma, aparece o filtro de subtag. Filtrar pela tag inclui as subtags dela.
- **Orçamento de tag de receita:** quando no mês a tag só tem receitas, a barra vira verde e mostra "Entrou X de Y" (meta de receita).
- **Receitas e investimentos** mostram a tag na lista.
- **Celular:** a página não passa mais da largura da tela (os seletores com nomes compridos alargavam tudo).

## Ajustes de 08/11
- **Tags e subtags em blocos:** cada tag é um cartão com limite e subtags; na tela Subtags, cada tag tem o próprio botão "+ Subtag". Arquivadas vão para o fim, apagadas.
- **Excluir tag/subtag:** além de arquivar. Lançamentos e recorrentes com ela ficam "Sem tag" (dos dois, pois a tag é compartilhada); subtags dela e limites dela são apagados. Pede confirmação mostrando o que será afetado.
- **Aba Orçamento:** renda base = o que já entrou no mês. Compara a soma dos limites das tags de gasto com essa renda ("cabe" / "passa R$ X"). Limites são editados ali (saíram do formulário de tag). Tags usadas só com receitas nos últimos 12 meses ficam em "Metas de receita" e não entram na soma. A tela Mês mantém o cartão resumido com o botão "Planejar".
- **Gasto extraordinário:** marcação no lançamento de gasto. Conta no que saiu e na sobra real, mas fica fora da barra da tag; aparece como "+ R$ X extraordinário". Em compra parcelada, vale para todas as parcelas.
- **Vírgula automática:** nos campos de dinheiro, os dígitos entram pela direita (4890 → 48,90). Valor colado é lido como está escrito (1.500 → 1.500,00).

## Ajustes de 08/11 (2)
- **Aba Subtags removida:** cada bloco da aba Tags lista as subtags dela, com editar, arquivar e excluir, e um botão "+ Subtag" que já abre com a tag escolhida. Editar uma subtag permite trocá-la de tag.

## Ajustes de 08/11 (3)
- **Valor de cada parcela:** no crédito com mais de uma parcela, aparece a lista das parcelas com a data da fatura de cada uma e o valor, já dividido igual. Mudar uma parcela atualiza o total; mudar o total volta a dividir igual. Parcela vazia impede salvar.

## Ajustes de 12/11
- **Orçamento por tag soma todo dinheiro que saiu:** gasto, investimento e doação lançados numa tag contam na barra dela (tela Mês e aba Orçamento). Os totais do topo (Entrou, Saiu, Investido, Doações, Livre) e o "Gasto até agora" continuam separados.

## Ajustes de 12/11 (2)
- **Filtros da lista do Mês:** resumo do que está filtrado (quantos lançamentos, quanto saiu e quanto entrou); ordenar por data da compra (recentes ou antigos) ou por valor (maior ou menor); em "Mais filtros", data da compra de/até e valor mínimo/máximo; botão "Limpar". O filtro de data usa a data da compra, não o dia em que conta na fatura.

## Ajustes de 12/11 (3)
- **Livre planejado × Saldo atual:** o antigo "Livre" virou "Livre planejado" (mês inteiro, inclusive o que ainda vai cair). Novo cartão "Saldo atual" (só no mês corrente): entrou − saiu − investido − doado de tudo que já aconteceu até hoje, somando conta e dinheiro vivo; no crédito vale o dia da fatura. Como o saldo do mês anterior é lançado como receita, ele fica igual ao saldo real.

## Ajustes de 12/11 (4)
- **Tag de investimento fica verde ao passar do limite:** vale para a tag-mãe que só tem lançamentos do tipo Investimento (no mês, na tela Mês; nos últimos 12 meses, na aba Orçamento). Ela não fica laranja aos 80%; ao chegar ou passar do limite, a barra e o texto ficam verdes.

## Ajustes de 13/11
- **Extraordinário parcial:** ao marcar "Gasto extraordinário", aparece "Quanto disso é extraordinário" (vem com o total). Só essa parte fica fora do orçamento; o resto conta na barra da tag. No parcelado, a parte é dividida entre as parcelas na proporção de cada uma. Precisa da migracao-004. Sem ela, marcar o lançamento inteiro continua funcionando.

## Ajustes de 20/11
- **Criar tag ou subtag dentro do lançamento:** no seletor de Tag há "+ Nova tag…" e no de Subtag, "+ Nova subtag…" (o campo de subtag aparece para qualquer tag escolhida). Abre um painel no próprio formulário, com nome, as mesmas cores, "Outra cor" e ícones da aba Tags; ao criar, volta ao lançamento com tudo preservado e a tag nova selecionada. Vale também no formulário de recorrente. Esc e "Voltar" só fecham o painel. Editar, arquivar e excluir continuam na aba Tags.

## Ajustes de 20/11 (2)
- **App instalável (PWA):** nome "Controle de Finanças Pessoais", curto "Finanças pessoais", ícone de moeda caramelo com "R$" no fundo café. O service worker busca a página sempre da internet primeiro (para pegar versões novas) e guarda uma cópia para abrir sem conexão; ícones, fontes e bibliotecas vêm da cópia guardada; dados do Supabase nunca passam pelo cache.

## Ajustes de 20/11 (3)
- **Privacidade no banco (migracao-005):** o banco só entrega a cada conta os próprios lançamentos, recorrentes, limites, metas, valores guardados e perfil. Antes só a tela escondia.
- **Tags por pessoa:** as tags de hoje ficam com o dono indicado pelo e-mail no script; cada outra conta recebe uma cópia (mesmo nome, cor, ícone, arquivamento e subtags), e os lançamentos, recorrentes e limites dela passam a apontar para a cópia. Daí em diante, criar, editar, arquivar ou excluir uma tag só afeta quem é dono dela. *Se errado:* uma tag nova criada por um não aparece para o outro; é preciso criar nas duas contas.
- **Subtag em tag de outra pessoa:** o banco não impede tecnicamente (a checagem causava recursão nas regras), mas a tela só mostra as suas tags, então isso não acontece pelo app.
- **Backup:** importar traz as suas tags; backup antigo, sem dono nas tags, também é aceito.

## Ajustes de 20/11 (4)
- **Ocultar valores:** botão de olho no topo, em todas as telas. Desfoca valores, totais, saldos, lançamentos, resumos e gráficos (o layout não muda). Continuam visíveis os limites de orçamento ("de R$ 800"), a soma dos limites, o "Meu limite" das tags e o alvo das metas. Fica lembrado neste aparelho. Formulários abertos mostram os números normalmente. *Se errado:* a barra do orçamento ainda mostra a proporção gasta, e com o limite visível dá para estimar o gasto.

## Ajustes de 20/11 (5)
- **"Saiu" soma tudo que saiu:** na tela Mês e na aba Ano, o cartão Saiu = gastos + investido + doações e vem depois de Investido e Doações, para a conta fechar (Entrou − Saiu = Livre). Abaixo dele aparece "só gastos R$ X". Nos cartões de cada mês da aba Ano, o "Saiu" também soma tudo (saiu a linha "Doado"). A aba Orçamento ("Gasto até agora") e os Dashboards continuam contando só gastos.

## Ajustes de 22/11
- **Lembrete diário por notificação (migracao-006 + Edge Function `lembrete-diario`):** o banco chama a função a cada 15 minutos; ela pergunta ao banco quem deve ser avisado e envia. Cada pessoa tem a própria configuração, em Configurações → Lembrete diário. Tudo salva sozinho.
- **Janela de envio:** do horário escolhido até 1 hora depois, uma vez por dia. *Se errado:* se o agendamento ficar parado por mais de 1 hora, o lembrete daquele dia não sai. Ligar o lembrete depois do horário também só avisa no dia seguinte.
- **"Cancelar a notificação se já houver um lançamento no dia"** (vem ligado): conta o lançamento **criado** hoje, não a data da compra. Lançar hoje uma compra de ontem também conta.
- **Frases:** 33 prontas: Buffett, Munger, Graham, Franklin, Bogle, Lynch, Housel, Sêneca, Kiyosaki, Samuelson e Rohn, só com autoria conhecida, mais 5 de personagens sobre dinheiro (Tio Patinhas, Seu Madruga, Tyler Durden, Sr. Siriguejo, Jordan Belfort; migracao-007). Saíram a do Dave Ramsey e a do Buffett sobre a maré. As traduções são livres. Cada um liga/desliga autores, escolhe a origem (prontas e minhas, só prontas, só minhas) e cria as próprias, que o outro não vê. A frase é sorteada e não repete a do dia anterior. Uma frase pronta não pode ser editada pelo app.
- **Aparelhos:** cada aparelho ativado recebe o lembrete; ativar também liga o lembrete. Se o mesmo aparelho for usado pelas duas contas, fica com quem ativou por último. Aparelho que desinstalou o app é removido no primeiro envio que falhar. *Se errado:* sair da conta não desativa o aparelho; é preciso tocar em "Parar de receber neste aparelho".
- **Sem bibliotecas na função:** criptografia (RFC 8291) e assinatura (RFC 8292) com WebCrypto, testadas com o exemplo do RFC. A função confere sozinha o segredo do agendamento e o login de quem pede o teste, por isso a verificação de JWT do Supabase fica desligada.
- **iPhone:** só funciona com o app instalado na Tela de Início (iOS 16.4+); a tela avisa quando não está.
- **Reconexão automática do aparelho:** ao abrir o app (e a tela de Configurações), se você tocou em "Receber neste aparelho" e a permissão continua concedida, o app refaz e registra a inscrição sozinho, sem perguntar. Isso cobre o Chrome trocando o endereço de notificação e a função apagando uma inscrição que falhou. Quem tocou em "Parar de receber" não é reinscrito. A escolha fica guardada no aparelho. *Se errado:* se a inscrição cair, só volta quando o app for aberto.
- **Troca em segundo plano:** quando o Chrome renova a inscrição do aparelho (evento `pushsubscriptionchange`, Chrome 138+), o service worker cria a nova e pede à função para trocar o endereço antigo pelo novo, sem login e sem abrir o app. O endereço antigo é a prova; o app o guarda num cofre do navegador para quando o Chrome não o informa. *Se errado:* se o Android ou o Chrome tirar a permissão de notificação, nada volta sozinho; é preciso reativar.
- **Ícone da notificação:** `icon` aponta para um PNG totalmente transparente (`icone-transparente.png`): sem `icon` o Chrome mostra um círculo cinza com a letra do site (ícone fantasma, igual na agenda); com o logo, ele aparecia duas vezes (07/12). Na barra de status do Android vai um "R$" branco em fundo transparente (`icone-notificacao.png`).
- **Correção (22/11):** a tela do lembrete dizia "rode a migração 006" mesmo com ela rodada. A busca da configuração ordenava por uma coluna `id` que essa tabela não tem.

## Ajustes de 25/11
- **Lembrete com botão Salvar:** as mudanças ficam só na tela (a prévia acompanha) até tocar em **Salvar**. Aparece "Alterações não salvas" enquanto houver diferença. As opções de frase (incluir, origem, autores) foram para dentro do card do lembrete, para um Salvar só. "Minhas frases" continua gravando na hora (adicionar, editar, excluir). "Enviar teste" pede para salvar antes, se houver mudança. Tocar em "Receber neste aparelho" liga o lembrete no banco sem gravar o resto do rascunho.
- **Tema escuro:** Configurações → Aparência: Automático (segue o celular ou o computador), Claro ou Escuro, guardado no aparelho. Aplicado antes de a página aparecer (não pisca no claro). Cores de café escuro; o botão principal fica creme com texto escuro. Os gráficos leem as cores do tema ao desenhar; se o celular trocar de tema com o app aberto, a tela é redesenhada. A barra de status do celular acompanha.

## Tags e orçamento
- **Só um nível de subtag.** Uma tag que tem subtags não pode virar subtag.
- **Limite mensal** fica no formulário da tag principal. Apagar o valor remove o limite.
- **No "Juntos",** os limites dos dois são somados.

## Telas
- **Recorrentes** mostra só os seus.
- **Encerrar recorrente:** o último lançamento é no mês atual. Não há como reativar; é preciso criar outro.
- **Retirada de meta:** basta guardar um valor negativo.
- **Subtags nos Dashboards** abrem pelos botões abaixo do gráfico (melhor no celular).
- **Comparativo entre anos:** uma linha de gastos por mês para cada ano (últimos 5 anos).
- **CSV** usa ponto e vírgula e vírgula decimal (padrão do Excel em português).
- **Importar backup** traz de volta só o que falta: as tags e os seus registros.

## Técnica
- **Login e dados no Supabase,** com RLS:
  - cada um vê e grava só o que é seu, inclusive as tags;
  - lançamentos só apontam para recorrentes seus;
  - valores guardados só vão para metas suas.
- **Buscas** são feitas em páginas de 1000 linhas, para anos de histórico não serem cortados.
- **Testes:**
  - regras de dinheiro em Node;
  - banco com RLS num Postgres local;
  - interface no Chrome com um banco em memória que imita o RLS.
  - *Se errado:* uma diferença em relação ao Supabase real só aparece no seu teste de uso.

## Ajustes de 30/11 — reembolsos
- **Devolução é um gasto negativo ligado à compra** (`reembolso_de`), na tag e subtag da compra. Nunca vira receita nem cai em tag vazia.
- **Conta o que voltou, na data em que voltou** (no cartão, a data do estorno). Enquanto não volta, a pendência continua contando como gasto na compra.
- **"Minha parte"** (vazia = a compra inteira é minha): "Reembolsos a receber" = total − minha parte − devolvido. É só informação; não muda gasto nem saldo.
- **Parcelado:** a minha parte é dividida entre as parcelas, como o extraordinário. Cada devolução fica ligada à parcela em que foi registrada, então a pendência é por parcela.
- **Cartão "Reembolsos a receber"** fica dentro de "Saldo atual" no mês atual, e na linha de "Livre planejado" nos outros meses. Conta só as compras do mês mostrado.
- **Apagar a compra apaga as devoluções ligadas** (cascata no banco). A tela avisa antes.
- **Estorno antigo** (negativo sem vínculo) continua aparecendo como antes, só ao editar.
- **Formulário (01/12, mudado em 01/01/2027):** checkbox "Parte disso é de outra pessoa"; ao marcar, abre o campo "Quanto é dela?". Digita-se a parte da outra pessoa, não a sua (pedido do Matheus), e o banco continua guardando a sua (`minha_parte_cents` = valor − parte dela). Vem com metade sugerida; tocar no campo já seleciona a sugestão, e é só digitar por cima. Os atalhos "Metade" e "Tudo é dela" acompanham o valor, inclusive ao mexer numa parcela, até você digitar. Embaixo, "Você fica com R$ X · vão te devolver R$ Y". Marcado e vazio não salva. Desmarcar ao editar limpa a divisão.
- **Tela "Reembolsos a receber" (01/12):** item no menu, com tudo o que falta voltar de qualquer mês (compras com minha parte menor que o total), o total e o botão "Registrar devolução" em cada uma. A linha em "Saldo atual" abre essa tela ao tocar. É só controle: não muda gasto nem saldo.

- **Devolução no cartão (01/12):** "Registrar devolução" pergunta "Como voltou?": Pix/dinheiro (conta na data em que voltou) ou Estorno no cartão (cai na fatura, que vem sugerida pela regra do dia 10). Assim o estorno abate a fatura certa, como no banco.
- **Campos mais bonitos (01/12):** tag e subtag usam um dropdown no estilo da agenda (campo fechado mostra a tag como pílula colorida com ícone e seta; a lista aberta mostra cada tag como pílula cheia, o escolhido em negrito, "Sem tag" como linha simples com check). Datas e meses usam calendário próprio, no tema do app, em vez do seletor do navegador (lançamento, fatura, devolução, filtros, meta, recorrente). O `<select>`/`<input>` original continua escondido como fonte do valor.
- **Editar devolução (01/12):** na lista, o lápis de uma devolução abre a mesma tela simples do "Registrar devolução", com Pix, Dinheiro ou Estorno no cartão.
- **Orçamento: seção "Sem planejamento" (06/12):** tags com gasto no mês e sem limite aparecem embaixo do Orçamento da tela inicial (nome + valor, barra fina apagada, sem "de R$ X"). Subtag soma na tag-mãe; só gastos comuns (investimento/doação têm cartão próprio); parte extraordinária fica de fora; gasto sem tag não entra.
- **Devolução de compra extraordinária (08/12):** a devolução herda o extraordinário da compra, para abater da parte que ficou fora do orçamento (antes abatia da parte comum e o card mostrava menos do que realmente saiu). Migração 009 corrige as já cadastradas.
- **Saldo anterior (11/12):** novo primeiro card do resumo = tudo que entrou menos o que saiu em todos os meses antes do mostrado (calculado, nunca lançado; corrigir um mês antigo corrige a cadeia). Entra no **Livre planejado** e no **Saldo atual**. "Reembolsos a receber" virou o 8º card (link para a tela).
- **Cupom de desconto (11/12):** pendência fechada sem dinheiro. Fica na própria compra (`reembolso_cupom_cents`, `reembolso_cupom_data`), não é gasto negativo: não muda gasto nem saldo. Ao lançar a compra com o cupom, lançar já com o desconto aplicado.
- **Abatido numa dívida futura (11/12):** só um combinado (`reembolso_combinado_cents`); a pendência segue aberta ("a abater em dívida futura"). Ao criar um gasto, o bloco "Abater combinado (N)" oferece "Abater R$ X de “compra” aqui?"; marcado, vira uma devolução comum (Pix, na data do gasto) e o combinado some. O app usa o nome da compra, sem campo "Quem?". Migração 010.
- Limite conhecido: cupom registrado não tem tela de edição ainda.

## Revisão de 23/12
Onde algo acima disser o contrário, vale o que está aqui.

- **Metas e Recorrentes saíram do app** (migração 011): toda movimentação é lançada à mão. "Metas de receita", no Orçamento, virou "Receitas esperadas". Backups antigos ainda importam; metas e recorrentes neles são ignorados.
- **Devolução abate primeiro do extraordinário** da compra; só o que passar abate da parte comum. É calculado na hora, inclusive entre meses, e não depende mais de marcação na devolução (migração 009). *Uso:* para tirar do orçamento a parte de outra pessoa, marque essa parte como extraordinária; quando ela devolver, o extraordinário zera e a sua parte fica no orçamento. O app não faz isso sozinho.
- **Tela Mês:** Saldo atual no topo; Entrou, Saiu e Resultado do mês (só o mês, sem o que veio de antes); o resto em "Ver detalhes". "Livre planejado" virou "Previsão para o fim do mês". Mês passado mostra "Fechou o mês com".
- **Lista por dia**, com total; compras no crédito ficam juntas em "Fatura do cartão", na data da fatura. Ordenar por valor desliga os grupos. Devolução aparece em verde, com "+".
- **Tocar na linha edita;** Excluir fica dentro da edição, sem confirmação, com "Desfazer" por 5 segundos. *Se errado:* depois dos 5 segundos, só o backup traz de volta.
- **Lançamento:** a data fica no formulário; "Mais opções" tem só extraordinário e dividido. Salvar fica fixo embaixo. Crédito avisa em que mês caiu.
- **Barra inferior** (Mês, Orçamento, +, Gráficos, Mais) no lugar do menu do topo.
- **Reembolsos por compra:** parcelas dentro do mesmo cartão. Cupom e combinado podem ser removidos na edição da compra.
- **Gráficos:** tags sem gasto ficam escondidas até tocar em "Ver as N sem gasto".
- **Editar parcela** não muda tipo nem pagamento. Mudar a tag da compra leva as devoluções junto. Compra com devolução não muda de tipo.
- **Nada duplica:** os ids nascem no formulário e o banco recusa a repetição. "Abater combinado" vai no máximo até o valor do gasto (no parcelado, da 1ª parcela); o resto continua combinado.
- **Falha de rede** mostra o erro com "Tentar de novo", nunca um saldo incompleto. Sair apaga os dados da página. App aberto na virada do dia se atualiza ao voltar para ele.
- **Backup** inclui frases próprias e o lembrete. O CSV protege textos que virariam fórmula.
- **Arquivar uma tag-mãe** esconde também as subtags dela no lançamento; o app avisa.

## Avaliação de 23/12
- **Bibliotecas em `lib/`** (Supabase 2.45.4 e Chart.js 4.4.1, copiadas dos pacotes oficiais do npm), em vez de um serviço externo. Para atualizar: trocar o arquivo, o nome no `index.html` e no `sw.js`, e subir a versão do cache.
- **A página só envia dados ao Supabase** (Content-Security-Policy no `index.html`). *Se errado:* um serviço novo só funciona depois de entrar nessa lista.
- **Sair** encerra só o aparelho em uso. Sem internet e com o login guardado, o app avisa em vez de pedir a senha.
- **Salvar de novo depois de uma falha** troca a primeira gravação pelo que está na tela.
- **Editar "Todas" as parcelas** só muda as faturas se a data da fatura mudar.
- **Gráficos:** mês e ano só ficam gravados se forem diferentes dos atuais.
- **Lembrete:** o aparelho é de quem tocou em "Receber". Outra conta que entrar nele precisa tocar também. Um aparelho com problema não segura os seguintes (limite de 10 segundos por envio).
- **Banco (migração 012):** o fuso é só o de São Paulo e o endereço de notificação só pode ser de Google, Apple, Mozilla ou Microsoft. *Se errado:* um navegador com outro serviço não consegue ativar o lembrete.
- **Repositório público:** sem nomes completos nem e-mails nos testes; o `.gitignore` barra backups, CSV e chaves.

## Temas e animações (01/01/2027)
- **Mesmos temas da agenda:** Azulejos (4 desenhos, 12 cores), Castelo, Reino dos dragões, Biblioteca do mago, Formas e Sumi-ê, em claro e escuro. O Café continua igual e é o padrão. A escolha fica em Configurações › Aparência e vale só no aparelho (`financas-visual`). Sem mudança no banco.
- **Cópias da agenda:** `css/temas-cores.css`, `css/temas-estampas.css` e `temas/` (desenhos parados e tiras das cenas vivas) são as da agenda-estudos. Para mudar uma cor ou um desenho, mude lá e copie. O que é deste app está em `css/temas.css`. *Se errado:* os dois apps ficam diferentes.
- **Chaves com prefixo `financas-`:** os apps do mesmo endereço dividem o armazenamento do navegador. Só `tema` (claro, escuro ou automático) já existia sem prefixo e ficou assim.
- **No Mês, o saldo fica na cena do alto**, com o olho ao lado. Ao rolar, a cena sobe inteira; quando ela sai, entra a barra de sempre, com o olho. Nas outras telas não há cena: quem entra nelas quer os dados logo no topo.
- **O desenho nunca fica por baixo de texto, marca ou botão.** Em celular estreito a arte escorrega para a direita. Há teste com saldo de seis dígitos de 320 a 412 px.
- **Cor da tag:** fica o matiz escolhido; claridade e força vêm do tema. Nos gráficos também.
- **Orçamento nos temas:** a barra em dia usa um tom quieto, e a de limite estourado, a cor de alerta, lisa como no Café. *Motivo:* nos temas vermelhos, toda barra parecia estourada. Até 01/01/2027 a estourada era também listrada; o Matheus não gostou. O "passou R$ X" embaixo diz o mesmo sem depender da cor.
- **Animações sempre completas,** sem opção de diminuir ou desligar nas Configurações (escolha do Matheus). O app só fica parado se o aparelho pedir menos movimento: `data-mov`, no `<html>`, é `tudo` ou `nada`. Valem no Café também.
  - *De uso:* janela sobe do rodapé e desce por ele; a tela nova vem do lado do botão tocado, e o mês, do lado da seta; número que mudou gira só nos algarismos diferentes; barra e gráfico partem de onde estavam; lançamento salvo acende na lista, e os outros abrem ou fecham espaço; campo que aparece abre lugar; a troca de tema se abre em círculo.
  - *Da cena:* as da agenda (ver abaixo), no alto do Mês, e a linha de hoje na lista. A cena nasce quando o Mês abre e reage quando um lançamento é salvo e quando o mês muda.
  - Regras: resposta ao toque em até 0,3 s; janela, 0,4 s; número, barra, gráfico e troca de tema, até 0,65 s. Nada impede o toque nem atrasa a gravação; digitar e filtrar não animam nada.
- **Mesma cena e mesma regra de movimento da agenda** (pedido do Matheus, que comparou as duas lado a lado e escolheu a da agenda para os dois apps). Em pixel, `js/cenas.js` mostra uma tira de quadros por cima do desenho parado, 8 por segundo (`temas/<tema>-<cor>-<topo|larga>-<dia|noite>.webp`): os 24 primeiros são a volta contínua, e os outros, o acontecimento (o dragão cospe fogo, o cavaleiro sai do portão, o livro voa). Em vetor, as peças de azulejo viram, o sol se põe e nasce, e as pétalas caem. Para mudar uma cena, mude na agenda e copie. *Se errado:* os dois apps voltam a ficar diferentes.
  - Para quando sai da vista, com o app em segundo plano ou após 1 minuto sem toque (`data-descanso`, que também para a linha de hoje).
  - Da agenda não vieram as pecinhas que estouram ao cumprir um bloco: aqui o que se salva quase sempre é gasto, e gasto não se comemora.
  - O que foi daqui para lá: o descanso, a troca de tema em círculo, o número que gira e o item recém-criado que nasce aceso.
- **Troca de tema:** tocando em vários temas depressa, vale o último. O toque dado enquanto o círculo se abre vai para o botão que está embaixo: o Chrome o entrega à página, mesmo com `pointer-events: none`, e ele se perdia. Quem já saiu das Configurações quando o tema chega vê a tela em que está se refazer.
- **Versão nos endereços:** `css/` e `js/` levam `?v=N`, igual ao número do cache no `sw.js`; um teste confere. *Se errado:* o app instalado abre a página nova com o estilo antigo.
- **Ícone neutro**, em grafite e branco, par do da agenda, com nome de arquivo novo (o Chrome só troca o ícone instalado quando o endereço muda). O desenho continua sendo a moeda com R$.

## Computador com zoom de 67% e cena sem tropeço (01/01/2027)
- **No computador, o topo começa na coluna do conteúdo:** título, saldo e cena usam `--coluna`, em % e não em `vw`, para a barra de rolagem do Windows não entrar na conta. O panorama é preso a ela (`--panorama`): o portão, o dragão e a coruja ficam perto do saldo, e o título, no céu, em qualquer monitor. *Motivo:* o Matheus usa o navegador com zoom de 67%, e aí a janela passa de 2.800 px: o título ficava na ponta da tela, em cima de uma torre, e as montanhas do Sumi-ê, atrás do saldo.
- **Janela mais larga que a cena (1.920 px):** no Reino e na Biblioteca, os vizinhos do panorama entram espelhados, no desenho parado e no canvas; repetidos, cortavam montanhas e livros ao meio. No Castelo ele se repete igual: a muralha já emenda, e espelhado as bandeiras virariam para o outro lado.
- **Letra de pixel nítida:** cada ponto dela precisa cair num número inteiro de pontos da tela. Por isso o valor tem 37,33 px no computador e 56 px com zoom de 67%; os títulos já tinham 28 px.
- **A cena se refaz quando a largura muda**, mesmo com a pessoa em outra tela. Escondida, a arte mede zero, e o canvas ficava com 2 px: a cena congelava até recarregar o app.
- **Mudar o mês troca só as folhas e flores.** O sol, o vento e a onda dos azulejos seguem de onde estão. *Se errado:* o sol pula de volta no meio do pôr do sol.
- **Versão nova com o app aberto:** ao voltar para o app, ele compara a data da publicação com a da página e recarrega sozinho, uma vez por versão, como na agenda. Com uma janela aberta ou um campo escrito e não salvo, espera a próxima volta.
- **Abrir a janela não mexe no que está atrás:** no computador, a barra de rolagem some com a janela aberta, e o lugar dela fica guardado em `--rolagem`. Sem isso, a página andava uns 8 px para o lado.
- **Toque igual ao da agenda:** todo botão encolhe para 97%; nos temas em pixel, afunda 2 px.

## Linha de hoje e cores das tags nos temas (01/01/2027)
- **Conteúdo antes do enfeite, na linha de hoje:** com gasto e entrada no mesmo dia, em 360 px, sobram de 0 a 18 px entre a data e os valores, e o dragão (26 px) caía em cima do "+". Agora o enfeite só aparece com pelo menos 56 px livres. Se nem a data e os valores cabem juntos, os valores descem para a linha de baixo. *Se errado:* "+R$ 20,00" parece "-R$ 20,00".
- **Cor da tag é um quadradinho nos temas em pixel** (`--rc: 4px`, igual à agenda) e um círculo nos outros. Redonda, com o canto em degrau (`corner-shape: notch`), ela sumia inteira: sem desenho e sem toque. Vale para qualquer botão redondo novo nesses temas.
