/**
 * MOCK do GLPI: guarda os lançamentos em memória, por pessoa, e some quando
 * o servidor reinicia. NADA vai para o GLPI.
 *
 * Na versão real, `lancar` vira (com o token de API DA PRÓPRIA PESSOA):
 *   GET  /initSession                     (App-Token + user_token da pessoa)
 *   GET  /Ticket/<chamado>                (o chamado existe e ela enxerga?)
 *   POST /Ticket/<chamado>/TicketTask     { input: { tickets_id, date: '<data> 09:00:00',
 *                                           actiontime: <minutos*60>, content: <descrição>,
 *                                           users_id_tech: <ela>, state: 2 } }
 *   GET  /killSession
 * e `desfazer` vira DELETE /TicketTask/<id> — só da tarefa que ela criou.
 * Isso é ESCRITA no GLPI: só entra com a regra de 09-limites-e-seguranca.md
 * atualizada para este bot.
 */

const MAX_POR_PESSOA = 500;
const porPessoa = new Map();   // pessoa -> [lançamento]
let sequencia = 0;

function lista(pessoa) {
    if (!porPessoa.has(pessoa)) porPessoa.set(pessoa, []);
    return porPessoa.get(pessoa);
}

function lancar(pessoa, l) {
    const itens = lista(pessoa);
    if (itens.length >= MAX_POR_PESSOA) itens.shift();
    const item = Object.assign({}, l, { id: `TESTE-${++sequencia}`, criadoEm: new Date().toISOString() });
    itens.push(item);
    return item;
}

function desfazer(pessoa, id) {
    const itens = lista(pessoa);
    const i = itens.findIndex((x) => x.id === id);
    if (i < 0) return false;
    itens.splice(i, 1);
    return true;
}

/** Lançamentos da pessoa, do mais novo para o mais velho, opcionalmente desde uma data. */
function listar(pessoa, desde) {
    return lista(pessoa).filter((x) => !desde || x.data >= desde).slice().reverse();
}

module.exports = { lancar, desfazer, listar, MOCK: true };
