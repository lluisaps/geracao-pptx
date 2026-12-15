/**
 * Lê "2h no chamado 1234 ontem, ajuste no login" e devolve o lançamento:
 *   { chamado: 1234, data: '2026-12-13', minutos: 120, descricao: 'ajuste no login' }
 *
 * Tudo por regex, sem agente (resposta na hora, sem consumir tokens). Vários
 * lançamentos numa mensagem: um por linha ou separados por ";".
 *
 * O que não der para ler fica null e vai em `faltando` — o cartão de
 * confirmação pede o campo; nada é adivinhado.
 */

const NUM_EXTENSO = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8 };
const DIAS_SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];

const LIMITE_MIN = 1;
const LIMITE_MAX = 12 * 60;      // um lançamento passa de 12 h? quase certo que é erro de digitação
const DIAS_PARA_TRAS = 31;       // lançamento mais velho que isso: confira antes

function semAcento(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function isoLocal(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hojeLocal(agora) {
    const d = agora ? new Date(agora) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Tira o trecho casado do texto (troca por espaços, MESMO tamanho, para os
 *  índices continuarem batendo com o texto original) e devolve o que casou. */
function extrair(estado, re) {
    const m = estado.resto.match(re);
    if (!m) return null;
    estado.resto = estado.resto.slice(0, m.index) + ' '.repeat(m[0].length) + estado.resto.slice(m.index + m[0].length);
    return m;
}

function lerDuracao(estado) {
    let m;
    // 1,5h  1.5 hora
    if ((m = extrair(estado, /\b(\d{1,2})[,.](\d{1,2})\s*h(?:oras?|rs?)?\b/))) {
        return Math.round(Number(`${m[1]}.${m[2]}`) * 60);
    }
    // 1h30, 1h 30min, 2h, 2 h
    if ((m = extrair(estado, /\b(\d{1,2})\s*h(?:oras?|rs?)?\s*(?:e\s*)?(\d{1,2})?\s*(?:min(?:utos?)?|m)?\b/))) {
        return Number(m[1]) * 60 + Number(m[2] || 0);
    }
    // 1:30h / 1:30
    if ((m = extrair(estado, /\b(\d{1,2}):([0-5]\d)\s*h?\b/))) {
        return Number(m[1]) * 60 + Number(m[2]);
    }
    // 90 min, 45 minutos
    if ((m = extrair(estado, /\b(\d{1,3})\s*(?:min(?:utos?)?|m)\b/))) {
        return Number(m[1]);
    }
    // meia hora, uma hora e meia, duas horas
    if ((m = extrair(estado, /\b(?:(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito)\s+horas?(\s+e\s+meia)?|meia\s+hora)\b/))) {
        if (!m[1]) return 30;
        return NUM_EXTENSO[m[1]] * 60 + (m[2] ? 30 : 0);
    }
    return null;
}

function lerData(estado, hoje) {
    let m;
    if (extrair(estado, /\banteontem\b/)) return isoLocal(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 2));
    if (extrair(estado, /\bontem\b/)) return isoLocal(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 1));
    if (extrair(estado, /\bhoje\b/)) return isoLocal(hoje);
    // 13/12, 13/12/2026, 13/12/26, 13-12
    if ((m = extrair(estado, /\b(?:dia\s+)?([0-3]?\d)[/-]([01]?\d)(?:[/-](\d{2}|\d{4}))?\b/))) {
        const dia = Number(m[1]), mes = Number(m[2]);
        let ano = m[3] ? Number(m[3]) : hoje.getFullYear();
        if (ano < 100) ano += 2000;
        const d = new Date(ano, mes - 1, dia);
        if (d.getMonth() !== mes - 1 || d.getDate() !== dia) return 'invalida';
        // sem ano e caiu no futuro: é do ano passado (ex.: "28/12" lido em janeiro)
        if (!m[3] && d > hoje) d.setFullYear(ano - 1);
        return isoLocal(d);
    }
    // segunda, terça-feira, na sexta: o último desses dias (hoje, se for hoje)
    if ((m = extrair(estado, /\b(?:n[ao]\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/))) {
        const alvo = DIAS_SEMANA.indexOf(m[1]);
        const volta = (hoje.getDay() - alvo + 7) % 7;
        return isoLocal(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - volta));
    }
    return null;
}

function lerChamado(estado) {
    let m;
    if ((m = extrair(estado, /(?:\b(?:chamado|ticket|glpi)\s*(?:n[ºo°.]*\s*)?#?|#)\s*(\d{1,7})\b/))) return Number(m[1]);
    // número solto de 3 a 7 dígitos ("lança 1h em 4567"): o que sobrou depois de data e duração
    if ((m = extrair(estado, /\b(\d{3,7})\b/))) return Number(m[1]);
    return null;
}

function limparDescricao(texto) {
    let t = texto.replace(/\s+/g, ' ').trim();
    const lixoInicio = /^(?:[,;:.\-–—]+|(?:por\s+favor|pfv|pf|lan[cç]a(?:r|e)?|lancei|registra(?:r)?|aponta(?:r)?|coloca(?:r)?|bota(?:r)?|horas?|no|na|nos|nas|em|de|do|da|pra|para|por|e|com|referente\s+a|ref\.?|sobre)\b)\s*/i;
    let antes;
    do { antes = t; t = t.replace(lixoInicio, '').trim(); } while (t !== antes);
    t = t.replace(/^(?:descri[cç][aã]o|desc|obs)\s*[:=-]\s*/i, '');
    t = t.replace(/[\s,;:\-–—]+$/, '').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}

/** Um lançamento a partir de um trecho de texto. */
function lerUm(trecho, agora) {
    const hoje = hojeLocal(agora);
    // o texto original fica para a descrição (com acento); as regex rodam na
    // versão sem acento e minúscula, de mesmo tamanho, então os índices batem
    const original = trecho.normalize('NFC');
    const estado = { resto: semAcento(original).toLowerCase() };
    if (estado.resto.length !== original.length) estado.resto = original.toLowerCase();   // garante índices iguais

    const antes = estado.resto;
    const minutos = lerDuracao(estado);
    const data = lerData(estado, hoje);
    const chamado = lerChamado(estado);

    // remonta o texto original sem os trechos tirados (onde o "resto" virou espaço)
    let sobra = '';
    for (let i = 0; i < original.length; i++) sobra += (estado.resto[i] === ' ' && antes[i] !== ' ') ? ' ' : original[i];
    const descricao = limparDescricao(sobra);

    const l = { chamado, data: data === 'invalida' ? null : data, minutos, descricao: descricao || null };
    return Object.assign(l, validar(l, agora, { dataInvalida: data === 'invalida' }));
}

/**
 * Confere um lançamento (o da mensagem ou o que voltou editado do cartão).
 * faltando = campos sem valor; avisos = valores estranhos que pedem um olhar.
 */
function validar(l, agora, extra) {
    const faltando = [], avisos = [];
    const hoje = hojeLocal(agora);
    if (!Number.isInteger(l.chamado) || l.chamado <= 0) faltando.push('chamado');
    if (!l.data) faltando.push('data');
    if (!Number.isInteger(l.minutos) || l.minutos <= 0) faltando.push('duração');
    if (!l.descricao) faltando.push('descrição');
    if (extra && extra.dataInvalida) avisos.push('A data escrita não existe no calendário.');
    if (Number.isInteger(l.minutos) && l.minutos > LIMITE_MAX) avisos.push('Mais de 12 h num lançamento só — confira a duração.');
    if (l.data) {
        const d = new Date(l.data + 'T00:00:00');
        if (d > hoje) avisos.push('A data é no futuro.');
        else if ((hoje - d) / 86400000 > DIAS_PARA_TRAS) avisos.push(`A data tem mais de ${DIAS_PARA_TRAS} dias.`);
        if (d.getDay() === 0 || d.getDay() === 6) avisos.push('A data cai num fim de semana.');
    }
    return { faltando, avisos };
}

/** Normaliza o que volta do cartão (navegador) — nunca confie no cliente. */
function normalizar(bruto) {
    const b = bruto || {};
    const chamado = Number(String(b.chamado == null ? '' : b.chamado).replace(/\D/g, '')) || null;
    const data = /^\d{4}-\d{2}-\d{2}$/.test(String(b.data || '')) ? String(b.data) : null;
    let minutos = Number(b.minutos);
    minutos = Number.isFinite(minutos) ? Math.round(minutos) : null;
    const descricao = String(b.descricao || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500) || null;
    return { chamado: chamado && chamado <= 9999999 ? chamado : null, data, minutos, descricao };
}

function querResumo(texto) {
    return /\b(minhas\s+horas|quantas\s+horas|resumo|o\s+que\s+(?:eu\s+)?lancei|meus\s+lan[cç]amentos|total\s+(?:de\s+)?hoje)\b/i.test(texto);
}

/**
 * A mensagem inteira: { tipo: 'resumo' } ou { tipo: 'lancamentos', lancamentos: [...] }
 * ou { tipo: 'nada' } quando não há nada que pareça lançamento.
 */
function interpretar(texto, agora) {
    const t = String(texto || '').trim();
    if (!t) return { tipo: 'nada' };
    if (querResumo(t)) return { tipo: 'resumo' };
    const partes = t.split(/\n|;/).map((s) => s.trim()).filter(Boolean).slice(0, 10);
    const lancamentos = partes.map((p) => lerUm(p, agora))
        // trecho sem chamado E sem duração não é lançamento ("oi", "obrigada")
        .filter((l) => l.chamado || l.minutos);
    if (!lancamentos.length) return { tipo: 'nada' };
    return { tipo: 'lancamentos', lancamentos };
}

function formatarDuracao(min) {
    if (!Number.isInteger(min)) return '—';
    const h = Math.floor(min / 60), m = min % 60;
    return h ? (m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`) : `${m} min`;
}

module.exports = { interpretar, validar, normalizar, formatarDuracao, LIMITE_MIN, LIMITE_MAX };
