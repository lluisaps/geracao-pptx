/**
 * Testes do intérprete do Diário de Horas (sem servidor, sem GLPI):
 *   node sites/diario-horas/teste-interpretar.js
 * "Hoje" fixo numa segunda-feira, 14/12/2026, para as datas relativas.
 */
const { interpretar } = require('./services/interpretar');

const AGORA = new Date(2026, 11, 14, 10, 0, 0);   // seg 14/12/2026
let ok = 0, falhou = 0;

function um(texto, esperado) {
    const r = interpretar(texto, AGORA);
    const l = r.lancamentos && r.lancamentos[0];
    const erros = [];
    if (!l) erros.push(`sem lançamento (tipo ${r.tipo})`);
    else for (const k of Object.keys(esperado)) {
        if (JSON.stringify(l[k]) !== JSON.stringify(esperado[k])) erros.push(`${k}: ${JSON.stringify(l[k])} ≠ ${JSON.stringify(esperado[k])}`);
    }
    if (erros.length) { falhou++; console.log(`✗ "${texto}"\n    ${erros.join('\n    ')}`); } else ok++;
}
function tipo(texto, t) {
    const r = interpretar(texto, AGORA);
    if (r.tipo === t) ok++; else { falhou++; console.log(`✗ "${texto}": tipo ${r.tipo} ≠ ${t}`); }
}

// o caso do exemplo
um('2h no chamado 1234 ontem, ajuste no login', { chamado: 1234, data: '2026-12-13', minutos: 120, descricao: 'Ajuste no login' });
// formatos de duração
um('1h30 no chamado 55 hoje, reunião', { minutos: 90, chamado: 55, data: '2026-12-14', descricao: 'Reunião' });
um('1h 15min #800 hoje teste', { minutos: 75, chamado: 800 });
um('1,5h chamado 900 hoje, deploy', { minutos: 90 });
um('1:45 chamado 901 hoje, deploy', { minutos: 105 });
um('45 min chamado 902 hoje, análise de log', { minutos: 45, descricao: 'Análise de log' });
um('meia hora no 4567 hoje, call', { minutos: 30, chamado: 4567 });
um('uma hora e meia no chamado 4568 hoje, call', { minutos: 90 });
um('duas horas chamado 4569 hoje, call', { minutos: 120 });
// datas
um('2h chamado 10 anteontem, x', { data: '2026-12-12' });
um('2h chamado 10 em 10/12, x', { data: '2026-12-10', chamado: 10 });
um('2h chamado 10 dia 03/11/2026, x', { data: '2026-11-03' });
um('2h chamado 10 na sexta, x', { data: '2026-12-11' });
um('2h chamado 10 terça-feira, x', { data: '2026-12-08' });
um('2h chamado 10 segunda, x', { data: '2026-12-14' });
um('2h chamado 10 em 28/12, x', { data: '2025-12-28' });            // sem ano e no futuro: ano passado
um('2h chamado 10 em 31/02, x', { data: null, faltando: ['data', ], avisos: ['A data escrita não existe no calendário.'] });
// chamado
um('lança 1h em 4567 hoje: reunião com cliente', { chamado: 4567, descricao: 'Reunião com cliente' });
um('ticket #77 1h hoje, x', { chamado: 77 });
um('GLPI 3210 1h hoje, x', { chamado: 3210 });
// faltando
um('2h ontem, ajuste no login', { chamado: null, faltando: ['chamado'] });
um('chamado 1234 ontem, ajuste', { minutos: null, faltando: ['duração'] });
um('2h chamado 1234, ajuste', { data: null, faltando: ['data'] });
um('2h chamado 1234 hoje', { descricao: null, faltando: ['descrição'] });
// avisos
um('13h chamado 1 hoje, maratona', { minutos: 780, avisos: ['Mais de 12 h num lançamento só — confira a duração.'] });
um('1h chamado 1 sábado, plantão', { data: '2026-12-12', avisos: ['A data cai num fim de semana.'] });
// acentos preservados na descrição
um('1h chamado 5 hoje, correção da integração', { descricao: 'Correção da integração' });

// vários de uma vez
{
    const r = interpretar('1h30 #4521 ontem reunião; 45min chamado 4522 ontem, análise de log', AGORA);
    const n = r.lancamentos ? r.lancamentos.length : 0;
    if (n === 2 && r.lancamentos[1].chamado === 4522 && r.lancamentos[1].minutos === 45) ok++;
    else { falhou++; console.log('✗ dois lançamentos numa mensagem:', JSON.stringify(r)); }
}
// não é lançamento / é resumo
tipo('oi, tudo bem?', 'nada');
tipo('obrigada!', 'nada');
tipo('quantas horas eu lancei hoje?', 'resumo');
tipo('me mostra o resumo', 'resumo');

console.log(`\n${ok} ok, ${falhou} falharam`);
process.exit(falhou ? 1 : 0);
