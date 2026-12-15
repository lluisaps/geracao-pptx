const fs = require('fs');
const path = require('path');
const cfg = require('../config');

/**
 * O que dá para resolver com regex, sem acordar o agente (zero token):
 *
 *  1. perguntas de "como funciona" — a resposta é a SEÇÃO do .md da base
 *     conhecimento/, lida na hora. Nada copiado aqui: a doc muda, a resposta
 *     muda junto;
 *  2. os campos do pedido (cliente, trimestre, robô, competência, tempo
 *     manual, custo/hora) em qualquer jeito comum de escrever — viram um
 *     cabeçalho padronizado que vai para o agente e a ficha do painel.
 *
 * Pedido de AÇÃO ("gera", "busca", "ajusta") nunca é respondido aqui: as
 * intenções exigem forma de pergunta e recusam verbos de ação.
 */

// ------------------------------------------------------------------ texto
function semAcento(t) {
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const MESES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const NOME_MES = '(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\\.?';
const ABREV = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function ano4(a) {
    const n = parseInt(a, 10);
    return n < 100 ? 2000 + n : n;
}
function am(ano, mes) {
    return `${ano}-${String(mes).padStart(2, '0')}`;
}

// mês escrito por extenso ou abreviado EXATO ("set", "set.", "setembro"):
// "outros", "marcar" e "dezena" não são mês. Para o período sem ano, que não
// tem o ano para confirmar que é data.
const MES_ESTRITO = '(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\\.?(?![a-z])';

/**
 * Ano do fim de um período escrito sem ano: o período mais recente que já
 * terminou ou termina neste mês (o ATE é de trimestre fechado). Em dez/2026,
 * "setembro a novembro" é 2026; em jan/2027, "outubro a dezembro" é 2026.
 */
function anoDoFim(mesFim, agora) {
    const h = agora ? new Date(agora) : new Date();
    return mesFim <= h.getMonth() + 1 ? h.getFullYear() : h.getFullYear() - 1;
}

// ------------------------------------------------------------- trimestre
/** {ini, fim} em AAAA-MM, ou null. Aceita os jeitos comuns de escrever.
 *  `agora` só para teste (o ano de um período escrito sem ano sai dele). */
function extrairPeriodo(texto, agora) {
    const t = semAcento(texto).toLowerCase();
    let m;

    // 2026-04 a 2026-06  |  2026/04 - 2026/06
    m = t.match(/(\d{4})[-/](\d{1,2})\s*(?:a|ate|-|–|—)\s*(\d{4})[-/](\d{1,2})/);
    if (m) return { ini: am(m[1], m[2]), fim: am(m[3], m[4]) };

    // 04/2026 a 06/2026
    m = t.match(/\b(\d{1,2})\/(\d{4})\s*(?:a|ate|-|–|—)\s*(\d{1,2})\/(\d{4})/);
    if (m) return { ini: am(m[2], m[1]), fim: am(m[4], m[3]) };

    // abril a junho de 2026 | abr/26 a jun/26 | abril de 2026 a junho de 2026
    const re = new RegExp(`\\b${NOME_MES}(?:\\s*(?:/|de)?\\s*(\\d{2,4}))?\\s*(?:a|ate|-|–|—)\\s*${NOME_MES}\\s*(?:/|de)?\\s*(\\d{2,4})\\b`);
    m = t.match(re);
    if (m) {
        const mi = MESES[m[1]], mf = MESES[m[3]], af = ano4(m[4]);
        const ai = m[2] ? ano4(m[2]) : (mi > mf ? af - 1 : af);
        return { ini: am(ai, mi), fim: am(af, mf) };
    }

    // 2º tri 2026 | 2o trimestre de 2026 | Q2/26 | 2T26
    m = t.match(/\b([1-4])\s*(?:º|o|°)?\s*(?:tri(?:mestre)?|t)\s*(?:de|\/)?\s*(\d{2,4})\b/)
        || t.match(/\bq([1-4])\s*[\/ -]?\s*(\d{2,4})\b/);
    if (m) {
        const q = parseInt(m[1], 10), a = ano4(m[2]);
        return { ini: am(a, q * 3 - 2), fim: am(a, q * 3) };
    }

    // SEM ANO: setembro a novembro | de agosto até outubro | jul-set
    const reSem = new RegExp(`\\b${MES_ESTRITO}\\s*(?:a|ate|-|–|—|\\/)\\s*${MES_ESTRITO}`);
    m = t.match(reSem);
    if (m) {
        const mi = MESES[m[1].slice(0, 3)], mf = MESES[m[2].slice(0, 3)];
        const af = anoDoFim(mf, agora);
        return { ini: am(mi > mf ? af - 1 : af, mi), fim: am(af, mf) };
    }

    // SEM ANO: 3º tri | 3o trimestre | Q4
    m = t.match(/\b([1-4])\s*(?:º|o|°)\s*tri(?:mestre)?\b/) || t.match(/\b([1-4])\s*tri(?:mestre)?\b/) || t.match(/\bq([1-4])\b/);
    if (m) {
        const q = parseInt(m[1], 10), a = anoDoFim(q * 3, agora);
        return { ini: am(a, q * 3 - 2), fim: am(a, q * 3) };
    }
    return null;
}

// ---------------------------------------------------------------- campos
const PARADA_CLIENTE = '(?=\\s*[,.;:!?\\n]|\\s+(?:trimestre|tri\\b|referente|competencia|robo|de\\s+\\d|do\\s+\\d|no\\s+\\d|para|q[1-4]\\b|[1-4]\\s*(?:º|o|°)?\\s*tri|\\d{1,4}[-/]|(?:de|em|entre)\\s+' + NOME_MES + '|' + NOME_MES + ')|$)';

function extrairCliente(texto) {
    const t = semAcento(texto);
    const pads = [
        // o nome começa com letra ou número: "ATE da , setembro…" (modelo
        // sem o cliente preenchido) não vira cliente ","
        new RegExp('\\bcliente\\s*[:=-]\\s*([A-Za-z0-9].*?)' + PARADA_CLIENTE, 'i'),
        new RegExp('\\bATE\\s+(?:da|do|de|das|dos|para\\s+[oa])\\s+([A-Za-z0-9].*?)' + PARADA_CLIENTE, 'i'),
        new RegExp('\\bATE\\s*[-–—:]\\s*([A-Za-z0-9].*?)' + PARADA_CLIENTE, 'i')
    ];
    for (const re of pads) {
        const m = t.match(re);
        if (m) {
            const nome = m[1].trim().replace(/^(?:cliente|a|o)\s+/i, '');
            // devolve com os acentos do texto original
            const ini = t.indexOf(m[1]);
            const original = ini >= 0 ? String(texto).substr(ini + (m[1].length - m[1].trimStart().length), nome.length) : nome;
            if (original && original.length <= 60 && !/^(trimestre|robo|robô)$/i.test(original)) return original.trim();
        }
    }
    return null;
}

function numero(s) {
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.'));
}

function extrairCampos(texto, agora) {
    const t = semAcento(texto).toLowerCase();
    const campos = {};

    const cliente = extrairCliente(texto);
    if (cliente) campos.cliente = cliente;

    const periodo = extrairPeriodo(texto, agora);
    if (periodo && periodo.ini <= periodo.fim) Object.assign(campos, periodo);

    let m = String(texto).match(/\brob[oô]\s*[:=-]?\s*([A-Z]{2,4}\d{2,3}|\d{1,4}(?:,\d{1,4})*)\b/i)
        || String(texto).match(/\b([A-Z]{2,4}\d{2,3})\b/);
    if (m) campos.robo = m[1].toUpperCase();

    m = t.match(/\bcompetencia\s*[:=-]?\s*([a-z]{3})[a-z]*\s*\/?\s*(\d{2})\b/);
    if (m && MESES[m[1]]) campos.competencia = `${ABREV[MESES[m[1]] - 1]}/${m[2]}`;

    // tempo manual: precisa da palavra "tempo"/"manual"/"por item" perto do número
    // ("tempo de execução de 40 min" é do robô, não é tempo manual: não conta)
    m = t.match(/\b(?:tempo\s+manual|manual)\b[^0-9\n]{0,30}?(\d+(?:[.,]\d+)?)\s*(?:min|minutos?)?\b/)
        || t.match(/\b(\d+(?:[.,]\d+)?)\s*(?:min|minutos?)\s*(?:por|\/|cada)\s*(?:item|caso|registro|execucao)/);
    if (m) campos.minutos_por_item = numero(m[1]);

    // custo/hora: "custo" ou "R$ ... /h"
    m = t.match(/\bcusto(?:\s*\/\s*hora|\s+(?:por\s+)?hora|\s+medio|\s+operacional)?[^0-9\n]{0,25}?(?:r\$\s*)?(\d+(?:[.,]\d+)?)/)
        || t.match(/r\$\s*(\d+(?:[.,]\d+)?)\s*(?:\/\s*h(?:ora)?|por\s+hora|a\s+hora)\b/);
    if (m) campos.custo_hora = numero(m[1]);

    // "não tenho tempo/custo", "a confirmar"
    // "a confirmar" vale só para o campo citado na frase; sem citar nenhum,
    // vale para os dois ("não tenho ainda", "a confirmar")
    if (/\b(?:nao\s+(?:tenho|temos|sei|informou|informaram)|sem)\b[^.\n]{0,40}\b(?:tempo|custo)\b|\b(?:tempo|custo)\b[^.\n]{0,50}\b(?:nao\s+(?:tenho|temos|sei)|a\s+confirmar)\b|\ba\s+confirmar\b/.test(t)) {
        const citaTempo = /\b(?:tempo|manual|minutos?)\b/.test(t);
        const citaCusto = /\b(?:custo|r\$|hora\s+da\s+equipe)\b/.test(t);
        const ambos = !citaTempo && !citaCusto;
        if (!('minutos_por_item' in campos) && (citaTempo || ambos)) campos.minutos_por_item = null;
        if (!('custo_hora' in campos) && (citaCusto || ambos)) campos.custo_hora = null;
    }
    return campos;
}

/** Linha de cabeçalho no formato do PROMPT.md, só com o que foi achado. */
function cabecalho(c) {
    const p = [];
    if (c.cliente) p.push(`Cliente: ${c.cliente}`);
    if (c.ini && c.fim) p.push(`Trimestre: ${c.ini} a ${c.fim}`);
    if (c.competencia) p.push(`Competência: ${c.competencia}`);
    if (c.robo) p.push(`Robô: ${c.robo}`);
    if ('minutos_por_item' in c) p.push(`Tempo manual: ${c.minutos_por_item == null ? 'a confirmar' : c.minutos_por_item + ' min por item'}`);
    if ('custo_hora' in c) p.push(`Custo/hora: ${c.custo_hora == null ? 'a confirmar' : 'R$ ' + c.custo_hora}`);
    return p.join(' | ');
}

// ------------------------------------------------- respostas da base
/**
 * A base é escrita para o agente: tem nome de campo do params.json, de
 * script e de forma do template. Para a gestora, isso é ruído — sai a
 * coluna de tabela que fala de campo/params e a linha que cita arquivo
 * técnico. O sentido da regra fica.
 */
const TECNICO = /\.py\b|params\.json|template\.pptx|"ocultar"|Painel de\s*$|Sele[cç][aã]o do PowerPoint/;

// termo técnico que ainda sobra em célula de tabela -> frase da gestora
const TRADUCAO = [
    [/`valor_gerado\.minutos_por_item`\s*preenchido/g, 'o cliente informou o tempo manual'],
    [/`volume_processado\.linhas`\s*existe/g, 'há execuções no banco'],
    [/`prevencao\.destaques`\s*existe/g, 'há dado no banco ou no GLPI'],
    [/`valor_gerado\.origem`/g, 'a origem do tempo e do custo']
];

// identificador de código entre crases: `modulo.funcao`, `campo_do_json`
const IDENT = /`[A-Za-z]+(?:[._][A-Za-z_]+)+`/;

/** Junta as linhas que o .md quebrou no meio da frase (largura de 78). */
function desquebrar(md) {
    const saida = [];
    let emBloco = false;           // dentro de ``` as linhas ficam como estão
    for (const l of md.split('\n')) {
        if (/^\s*```/.test(l)) { emBloco = !emBloco; saida.push(l); continue; }
        if (emBloco) { saida.push(l); continue; }
        const anterior = saida.length ? saida[saida.length - 1] : '';
        const continua = l.trim() && anterior.trim() && !/^\s*(?:[-*]\s|\d+[.)]\s|\||#|```)/.test(l)
            && !/^\s*(?:\||#|```)/.test(anterior);
        if (continua) saida[saida.length - 1] = anterior.replace(/\s+$/, '') + ' ' + l.trim();
        else saida.push(l);
    }
    return saida.join('\n');
}

/** Tira o "(`ident`)" e a frase inteira que depende de identificador. */
function semCodigo(linha) {
    if (/^\s*\|/.test(linha) || !IDENT.test(linha)) return linha;
    const limpa = linha.replace(/\s*\(\s*`[^`]+`\s*\)/g, '');
    if (!IDENT.test(limpa)) return limpa;
    const [, prefixo, corpo] = limpa.match(/^(\s*(?:[-*]\s+|\d+[.)]\s+)?)(.*)$/);
    const frases = corpo.split(/(?<=[.!?:;])\s+/).filter((f) => !IDENT.test(f));
    return frases.length ? prefixo + frases.join(' ') : '';
}

function paraGestora(md) {
    for (const [re, frase] of TRADUCAO) md = md.replace(re, frase);
    md = desquebrar(md).split('\n').map(semCodigo).join('\n');
    const linhas = md.split('\n');
    const saida = [];
    let tirarColuna = -1;
    let paragrafoTecnico = false;
    for (const l of linhas) {
        if (/^\s*\|/.test(l)) {
            const cel = l.trim().replace(/^\||\|$/g, '').split('|');
            if (tirarColuna < 0 && !/^[\s:|-]+$/.test(l)) {
                tirarColuna = cel.findIndex((c) => /campo|params/i.test(c));
            }
            if (tirarColuna >= 0) cel.splice(tirarColuna, 1);
            saida.push('|' + cel.join('|') + '|');
            continue;
        }
        tirarColuna = -1;
        // parágrafo de várias linhas: se uma linha é técnica, o parágrafo todo sai
        if (!l.trim()) { paragrafoTecnico = false; saida.push(l); continue; }
        if (TECNICO.test(l)) { paragrafoTecnico = true; continue; }
        if (paragrafoTecnico) continue;
        saida.push(l);
    }
    return saida.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function lerSecao(arquivo, titulo) {
    const texto = fs.readFileSync(path.join(cfg.repositorio, arquivo), 'utf-8').replace(/\r\n/g, '\n');
    const linhas = texto.split('\n');
    if (titulo === null) {             // a introdução: do título 1 até o 1º "##"
        const fim = linhas.findIndex((l, i) => i > 0 && /^##\s/.test(l));
        return linhas.slice(1, fim < 0 ? undefined : fim).join('\n').trim();
    }
    const ini = linhas.findIndex((l) => /^#{1,4}\s/.test(l) && l.replace(/^#+\s*/, '').startsWith(titulo));
    if (ini < 0) return null;
    const nivel = linhas[ini].match(/^#+/)[0].length;
    let fim = linhas.length;
    for (let i = ini + 1; i < linhas.length; i++) {
        const h = linhas[i].match(/^(#+)\s/);
        if (h && h[1].length <= nivel) { fim = i; break; }
    }
    return linhas.slice(ini + 1, fim).join('\n').trim();
}

const C = (n) => `conhecimento/${n}`;

// pergunta = começa com palavra interrogativa ou termina com "?"; ação = verbo de fazer
const PERGUNTA = /^(?:qual|quais|que|o\s+que|como|de\s+onde|onde|por\s*que|quando|quanto|quem|pode|posso|voce|vc|me\s+explica|explica)\b|\?\s*$/;
const ACAO = /\b(?:gera|gere|gerar|busca|busque|buscar|monta|monte|roda|rode|ajusta|ajuste|troca|troque|muda|mude|coloca|coloque|faz|faca|refaz|atualiza)\b/;

const INTENCOES = [
    {
        nome: 'saudacao',
        re: /^(?:oi|ola|opa|bom\s+dia|boa\s+tarde|boa\s+noite|ajuda|help|menu)[\s!.,]*$/,
        responder: () => ({
            texto: 'Oi! Eu monto o ATE do trimestre no modelo oficial. Para começar, me diga **o cliente e o trimestre** — por exemplo: *"ATE da V2, abril a junho de 2026"*. Se tiver, mande junto o **tempo manual por item** e o **custo/hora** da equipe do cliente.',
            opcoes: ['Quais slides o ATE tem?', 'O que você precisa de mim?', 'De onde vem a disponibilidade?']
        })
    },
    {
        nome: 'estrutura',
        re: /\b(?:quais|que|quantos)\s+slides\b|\bestrutura\s+(?:do|da|de)\s+(?:ate|apresentacao)\b|\bcomo\s+(?:funciona|e)\s+o\s+ate\b/,
        responder: () => ({
            fonte: C('01-estrutura-dos-slides.md') + ' → A sequência do ATE',
            texto: paraGestora(lerSecao(C('01-estrutura-dos-slides.md'), 'A sequência do ATE')),
            opcoes: ['De onde vem a disponibilidade?', 'Como são calculadas as horas poupadas?', 'O que você precisa de mim?']
        })
    },
    {
        nome: 'precisa',
        re: /\bo\s+que\s+(?:voce|vc)\s+precisa\b|\bo\s+que\s+(?:eu\s+)?(?:preciso|devo|tenho\s+que)\s+(?:te\s+)?(?:passar|informar|mandar|dizer|enviar)\b/,
        responder: () => {
            const prompt = fs.readFileSync(path.join(cfg.repositorio, 'PROMPT.md'), 'utf-8').replace(/\r\n/g, '\n');
            const campos = prompt.split('\n').filter((l) => /^(Cliente|Trimestre|Competência|Robô|Tempo manual|Custo\/hora):/.test(l))
                .map((l) => '- ' + l.replace(/\s{2,}/g, ' ').trim());
            return {
                fonte: 'PROMPT.md → CABEÇALHO',
                texto: 'O cabeçalho do pedido:\n\n' + campos.join('\n') +
                    '\n\nO resto eu busco sozinho: números na planilha, no banco e no GLPI; escopo e segmento no **Oráculo**; e os textos dos slides 6 a 8 nas **evidências do trimestre** (chamados e commits). Se quiser que entre algo que não está em registro, é só me dizer.',
                opcoes: ['Quais slides o ATE tem?']
            };
        }
    },
    {
        nome: 'limites',
        re: /\b(?:voce|vc)\s+(?:pode|consegue)\s+(?:alterar|apagar|mexer|gravar|escrever|editar)\b.*\b(?:banco|glpi|vault|chamado)\b|\bo\s+que\s+(?:voce|vc)\s+nao\s+(?:pode|faz)\b/,
        responder: () => ({
            fonte: C('09-limites-e-seguranca.md') + ' → O que o agente não faz',
            texto: '**Banco, GLPI e Oráculo são só leitura** — eu consulto, nunca altero.\n\n' +
                paraGestora(lerSecao(C('09-limites-e-seguranca.md'), 'O que o agente não faz'))
        })
    }
];

// "de onde vem X" / "como é calculado X" / "o que é X"
const METRICAS = [
    { re: /\bdisponibilidade\b/, arq: '02-valor-gerado.md', sec: 'Disponibilidade', nome: 'disponibilidade' },
    { re: /\b(?:horas?\s+poupadas?|horas?|dias?\s+uteis|economia|valor\s+(?:gerado|financeiro)|custo)\b/, arq: '02-valor-gerado.md', sec: 'As contas', nome: 'horas e economia' },
    { re: /\bassertividade\b|\bexcecao\s+de\s+negocio\b|\bfalha\s+do\s+robo\b/, arq: '07-status-e-assertividade.md', sec: null, nome: 'assertividade' },
    { re: /\bsla\b|\bchamados?\b/, arq: '04-glpi.md', sec: 'SLA', nome: 'SLA' },
    { re: /\bescopo\b/, arq: '05-oraculo.md', sec: 'Escopo: como condensar', nome: 'escopo' },
    { re: /\boportunidades?\b|\bsegmento\b/, arq: '05-oraculo.md', sec: 'Oportunidades no segmento', nome: 'oportunidades' },
    { re: /\bexecucoes\b|\bvolume\b|\bitens\s+processados\b/, arq: '03-banco-de-execucoes.md', sec: 'O que sai daqui', nome: 'execuções' },
    { re: /\bfalhas?\s+de\s+api\b|\bevitar\s+falhas\b|\bprevencao\b/, arq: '07-status-e-assertividade.md', sec: 'Grupos para volume e prevenção', nome: 'prevenção' }
];
const ORIGEM = /\b(?:de\s+onde\s+(?:vem|vem|sai|saem|vem\s+o|vem\s+a)|como\s+(?:e|sao|eh|voce)?\s*(?:calculad[oa]s?|calcula|medid[oa]|contad[oa]s?)|o\s+que\s+(?:e|significa|conta\s+como)|qual\s+(?:a|e\s+a)\s+regra)\b/;

// ------------------------------------------------------ porteiro do chat
/**
 * O chat só faz ATE. Mensagem que não é sobre isso recebe resposta fixa e
 * NÃO chega ao agente (zero token). Regras, nesta ordem:
 *
 *  1. pedido claramente fora do escopo (e-mail, código, tradução, piada,
 *     receita, outro assunto) -> recusa, mesmo no meio da conversa;
 *  2. pedido de segredo (senha, token, .env, credencial, string de conexão)
 *     -> recusa;
 *  3. tem termo do domínio (ATE, slide, robô, chamado, trimestre…) ou campo
 *     do pedido -> agente;
 *  4. conversa já começou e a mensagem é curta (resposta a uma pergunta do
 *     agente: "sim", "3", "aprovo") -> agente;
 *  5. o resto -> recusa educada, com atalhos.
 */
const DOMINIO = new RegExp([
    '\\bates?\\b', 'slides?', 'apresenta', 'pptx', 'deck', 'cliente', 'rob[oô]s?\\b', 'automa',
    'trimestre', '\\btri\\b', 'competencia', 'execu', 'assertividade', 'disponibilidade', '\\bsla\\b',
    'chamados?', 'glpi', 'escopo', 'entrega', 'melhoria', 'evolu', 'oportunidade', 'segmento',
    'prevencao', 'falha', 'status', 'volume', 'horas', 'economia', 'custo', 'tempo manual',
    'valor gerado', 'oraculo', 'oráculo', 'planilha', 'banco', 'capa', 'encerramento', 'gera', 'monta',
    'refaz', 'ajust', 'troca', 'tira', 'coloca', 'aprov', 'revis', 'confer', 'baixar', 'download',
    NOME_MES, '\\b20\\d{2}\\b', '\\bq[1-4]\\b'
].join('|'));

const FORA = /\b(?:escrev[ae]|redij[ae]|cri[ae]|faz|faca|monte|gere)\b[^.?!]{0,30}\b(?:e-?mail|mensagem\s+(?:de|para)\s+(?:whats|teams)|post|poema|musica|redacao|curriculo|codigo|script|programa|funcao|query|sql)\b|\b(?:traduz|traducao|piada|receita|horoscopo|previsao\s+do\s+tempo|noticias?|futebol|filme|serie)\b|\b(?:quem\s+(?:e|foi)\s+(?:o|a)\s+presidente|capital\s+d[aeo])\b/;

// ".env" fica fora do \b...\b: não existe fronteira de palavra antes do ponto
const SEGREDO = /\b(?:senhas?|passwords?|tokens?|credencia\w*|api[\s_-]?keys?|chave\s+(?:de\s+)?api|string\s+de\s+conexao|db_pass|glpi_(?:app|user))\b|(?:^|[^a-z0-9])\.env\b/;

const RECUSA_ESCOPO = {
    texto: 'Aqui eu só cuido de **ATEs** — buscar os números do trimestre, montar os slides e ajustar o que você pedir. Para outros assuntos, use o Claude direto.\n\nQuer começar um ATE? Me diga **o cliente e o trimestre**.',
    opcoes: ['Quais slides o ATE tem?', 'O que você precisa de mim?'],
    fonte: 'regras do chat'
};
const RECUSA_SEGREDO = {
    texto: 'Credenciais (senhas, tokens, `.env`, conexão do banco ou do GLPI) **não são mostradas no chat**. Quem mantém o portal configura isso no servidor.',
    fonte: 'regras do chat'
};

/** Resposta fixa quando a mensagem não deve ir ao agente, ou null. */
function porteiro(mensagem, conversaIniciada) {
    const t = semAcento(mensagem).toLowerCase().trim();
    if (!t) return null;
    if (SEGREDO.test(t)) return RECUSA_SEGREDO;
    if (FORA.test(t)) return RECUSA_ESCOPO;
    if (DOMINIO.test(t) || Object.keys(extrairCampos(mensagem)).length) return null;
    if (conversaIniciada && t.length <= 120) return null;
    return RECUSA_ESCOPO;
}

/**
 * Resposta pronta, ou null quando a mensagem precisa do agente.
 * {texto, fonte?, opcoes?}
 */
function responder(mensagem) {
    const t = semAcento(mensagem).toLowerCase().trim();
    if (t.length > 160 || ACAO.test(t)) return null;   // pedido de fazer algo: agente
    for (const it of INTENCOES) {
        if (it.re.test(t) && (it.nome === 'saudacao' || PERGUNTA.test(t))) return it.responder();
    }
    if (ORIGEM.test(t) || (PERGUNTA.test(t) && /\b(?:calcul|regra|significa)/.test(t))) {
        const met = METRICAS.find((x) => x.re.test(t));
        if (met) {
            const sec = lerSecao(C(met.arq), met.sec);
            if (sec) return { fonte: `${C(met.arq)} → ${met.sec || 'introdução'}`, texto: paraGestora(sec) };
        }
    }
    return null;
}

module.exports = { responder, porteiro, extrairCampos, extrairPeriodo, cabecalho, lerSecao, paraGestora };
