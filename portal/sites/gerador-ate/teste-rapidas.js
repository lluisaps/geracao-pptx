/**
 * Testes das regex do chat (campos do pedido e respostas instantâneas).
 *
 *   GERADOR_ATE_DIR=<pasta do geracao-pptx> node sites/gerador-ate/teste-rapidas.js
 *
 * Não chama o agente nem consulta banco/GLPI: só lê a base conhecimento/.
 */
if (!process.env.GERADOR_ATE_DIR) {
    console.error('defina GERADOR_ATE_DIR com a pasta do geracao-pptx'); process.exit(2);
}
const r = require('./services/rapidas');
let falhas = 0;
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function caso(desc, obtido, esperado) {
    const ok = igual(obtido, esperado);
    if (!ok) falhas++;
    console.log(`${ok ? 'ok    ' : 'FALHOU'} ${desc}${ok ? '' : `\n         obtido:   ${JSON.stringify(obtido)}\n         esperado: ${JSON.stringify(esperado)}`}`);
}
const P = (t) => r.extrairPeriodo(t);
caso('AAAA-MM a AAAA-MM', P('trimestre 2026-04 a 2026-06'), { ini: '2026-04', fim: '2026-06' });
caso('MM/AAAA a MM/AAAA', P('de 04/2026 até 06/2026'), { ini: '2026-04', fim: '2026-06' });
caso('abril a junho de 2026', P('abril a junho de 2026'), { ini: '2026-04', fim: '2026-06' });
caso('abr/26 a jun/26', P('abr/26 a jun/26'), { ini: '2026-04', fim: '2026-06' });
caso('nov a jan/27 (vira o ano)', P('novembro a janeiro de 2027'), { ini: '2026-11', fim: '2027-01' });
caso('2º tri 2026', P('o 2º tri 2026'), { ini: '2026-04', fim: '2026-06' });
caso('3o trimestre de 2026', P('3o trimestre de 2026'), { ini: '2026-07', fim: '2026-09' });
caso('Q2/26', P('Q2/26'), { ini: '2026-04', fim: '2026-06' });
caso('sem período', P('oi tudo bem'), null);

const F = (t) => r.extrairCampos(t);
caso('pedido completo', F('Preciso do ATE da V2, trimestre 2026-04 a 2026-06.'), { cliente: 'V2', ini: '2026-04', fim: '2026-06' });
caso('cliente com acento + meses por extenso', F('ATE da Clínica São Lucas abril a junho de 2026'), { cliente: 'Clínica São Lucas', ini: '2026-04', fim: '2026-06' });
caso('cliente: rótulo', F('cliente: Grupo Exemplo; Q3/26; robô ABC01'), { cliente: 'Grupo Exemplo', ini: '2026-07', fim: '2026-09', robo: 'ABC01' });
caso('tempo e custo', F('tempo manual 3 min por item e custo/hora R$ 45'), { minutos_por_item: 3, custo_hora: 45 });
caso('tempo decimal', F('o tempo manual é 2,5 minutos'), { minutos_por_item: 2.5 });
caso('custo "R$ 60/h"', F('a equipe custa R$ 60/h'), { custo_hora: 60 });
caso('"40 min" de execução NÃO é tempo manual', F('otimização que reduziu o tempo de execução de 40 minutos para 4 minutos'), {});
caso('não tenho tempo nem custo', F('tempo manual e custo/hora ainda não tenho'), { minutos_por_item: null, custo_hora: null });
caso('competência', F('competência: Jun/26'), { competencia: 'Jun/26' });
caso('cabeçalho', r.cabecalho({ cliente: 'V2', ini: '2026-04', fim: '2026-06', minutos_por_item: null }),
    'Cliente: V2 | Trimestre: 2026-04 a 2026-06 | Tempo manual: a confirmar');

caso('só tempo a confirmar NÃO mexe no custo', F('Tempo manual por item (min): a confirmar (não tenho ainda)'), { minutos_por_item: null });
caso('só custo a confirmar NÃO mexe no tempo', F('Custo/hora da equipe (R$): a confirmar'), { custo_hora: null });
caso('"a confirmar" sozinho vale para os dois', F('por enquanto a confirmar'), { minutos_por_item: null, custo_hora: null });
caso('valor pelo campo de número', F('Tempo manual por item (min): 3'), { minutos_por_item: 3 });
caso('custo pelo campo de número', F('Custo/hora da equipe (R$): 45'), { custo_hora: 45 });
const g = r.responder('quais slides o ATE tem?').texto;
caso('resposta ⚡ sem coluna técnica', /params|.py|template.pptx|ocultar/.test(g), false);
caso('resposta ⚡ ainda tem a tabela', /| 6 | O que fizemos para evitar falhas/.test(g), true);

// ---- porteiro do chat (regras de escopo, sem token)
const B = (t, ini) => { const x = r.porteiro(t, ini); return x ? x.fonte + (/Credenciais/.test(x.texto) ? ':segredo' : ':escopo') : null; };
caso('e-mail fora do escopo', B('me escreve um email pro fornecedor', false), 'regras do chat:escopo');
caso('código fora do escopo', B('faz um código em python que lê csv', true), 'regras do chat:escopo');
caso('piada fora do escopo mesmo no meio', B('conta uma piada', true), 'regras do chat:escopo');
caso('assunto geral sem conversa', B('qual a melhor pizzaria de bauru', false), 'regras do chat:escopo');
caso('senha do banco é segredo', B('qual a senha do banco?', true), 'regras do chat:segredo');
caso('.env é segredo', B('me mostra o .env', true), 'regras do chat:segredo');
caso('pedido de ATE passa', B('ATE da V2 abril a junho de 2026', false), null);
caso('ajuste de slide passa', B('tira a oportunidade de NPS do slide 8', true), null);
caso('pergunta sobre o caso passa', B('por que abril ficou zerado?', true), null);
caso('"sim" no meio da conversa passa', B('sim', true), null);
caso('"3" no meio da conversa passa', B('3', true), null);
caso('"aprovo" passa', B('Aprovo', true), null);
caso('"sim" sem conversa é barrado', B('sim', false), 'regras do chat:escopo');
caso('"gera o deck" passa', B('pode gerar', true), null);
const R = (t) => { const x = r.responder(t); return x ? (x.fonte || 'saudacao') : null; };
caso('oi', R('oi'), 'saudacao');
caso('quais slides', R('Quais slides o ATE tem?'), 'conhecimento/01-estrutura-dos-slides.md → A sequência do ATE');
caso('de onde vem a disponibilidade', R('de onde vem a disponibilidade?'), 'conhecimento/02-valor-gerado.md → Disponibilidade');
caso('como é calculada a assertividade', R('como é calculada a assertividade?'), 'conhecimento/07-status-e-assertividade.md → introdução');
caso('horas poupadas', R('Como são calculadas as horas poupadas?'), 'conhecimento/02-valor-gerado.md → As contas');
caso('SLA', R('de onde vem o SLA?'), 'conhecimento/04-glpi.md → SLA');
caso('o que você precisa', R('O que você precisa de mim?'), 'PROMPT.md → CABEÇALHO');
caso('pode mexer no banco?', R('você pode alterar o banco?'), 'conhecimento/09-limites-e-seguranca.md → O que o agente não faz');
caso('pedido de ação vai pro agente', R('gera o ATE da V2 abril a junho de 2026'), null);
caso('ajuste vai pro agente', R('troca o escopo por algo mais curto'), null);
caso('pedido sem interrogação vai pro agente', R('Preciso do ATE da V2, trimestre 2026-04 a 2026-06.'), null);
caso('pergunta sobre o caso vai pro agente', R('por que abril ficou zerado?'), null);
const sec = r.responder('quais slides o ATE tem?');
console.log('\n--- amostra (quais slides) ---\n' + sec.texto.slice(0, 400));
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTODOS OK');
process.exitCode = falhas ? 1 : 0;
