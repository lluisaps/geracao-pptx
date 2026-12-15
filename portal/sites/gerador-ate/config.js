const os = require('os');
const path = require('path');

/**
 * O "cérebro" do chat é o Claude Code rodando sem tela (-p) dentro do
 * repositório geracao-pptx — com o MESMO login/assinatura de quem o
 * instalou, sem chave de API à parte. Ele lê o CLAUDE.md e a base
 * conhecimento/ sozinho; o site só repassa mensagens e mostra os slides.
 *
 *   GERADOR_ATE_DIR     pasta do geracao-pptx (montar.py, gerar.py, .env,
 *                       planilha, -local.json)                 — obrigatória
 *   GERADOR_ATE_CLAUDE  executável do Claude Code              — padrão: "claude"
 *   GERADOR_ATE_VAULT   pasta do vault do Obsidian             — padrão: o que o
 *                       Obsidian registrou em %APPDATA%/obsidian/obsidian.json
 *   GERADOR_ATE_JOBS    pasta de trabalho de cada conversa     — padrão: temporária
 */
const fs = require('fs');

/**
 * Executável do Claude Code, achado a CADA uso: a extensão do VS Code se
 * atualiza sozinha e apaga a versão anterior (2.1.319 -> 2.1.325 quebrou o
 * chat no pentest de 16/11/2026). Ordem: GERADOR_ATE_CLAUDE se o arquivo
 * existir; senão a versão mais nova em ~/.vscode/extensions; senão "claude"
 * do PATH (instalação normal do Claude Code).
 */
function acharClaude() {
    const fixo = process.env.GERADOR_ATE_CLAUDE;
    if (fixo && (fs.existsSync(fixo) || !/[\\/]/.test(fixo))) return fixo;
    const ext = path.join(os.homedir(), '.vscode', 'extensions');
    try {
        const versao = (n) => (n.match(/(\d+)\.(\d+)\.(\d+)/) || []).slice(1).map(Number);
        const candidatos = fs.readdirSync(ext).filter((n) => n.startsWith('anthropic.claude-code-'))
            .sort((a, b) => {
                const va = versao(a), vb = versao(b);
                for (let i = 0; i < 3; i++) if ((va[i] || 0) !== (vb[i] || 0)) return (vb[i] || 0) - (va[i] || 0);
                return 0;
            });
        for (const c of candidatos) {
            for (const nome of ['claude.exe', 'claude']) {
                const p = path.join(ext, c, 'resources', 'native-binary', nome);
                if (fs.existsSync(p)) return p;
            }
        }
    } catch (_) { /* sem VS Code */ }
    return 'claude';
}

module.exports = {
    repositorio: process.env.GERADOR_ATE_DIR || '',
    get claude() { return acharClaude(); },
    vault: process.env.GERADOR_ATE_VAULT || '',
    // caminho LONGO: no Windows o tmpdir vem abreviado (ADMINI~1), que não casa com as
    // regras de permissão do agente e é barrado como "padrão de caminho suspeito"
    pastaTrabalhos: process.env.GERADOR_ATE_JOBS || path.join((() => {
        try { return require('fs').realpathSync.native(os.tmpdir()); } catch (_) { return os.tmpdir(); }
    })(), 'gerador-ate'),

    // uma resposta do agente pode buscar banco, GLPI e gerar o deck
    timeoutRespostaMs: 15 * 60 * 1000,

    // conversa (e a pasta dela) mais velha que isto é apagada
    validadeTrabalhoMs: 24 * 60 * 60 * 1000,

    limiteMensagem: 8000,

    // mensagens que chegam ao agente por conversa (as respostas por regex
    // não contam) — segura o consumo da assinatura; um ATE usa de 3 a 8
    limiteTurnos: Number(process.env.GERADOR_ATE_LIMITE_TURNOS) || 25,

    // quantos agentes rodam AO MESMO TEMPO (cada um é um claude + python):
    // segura a máquina e a assinatura se muita gente pedir junto
    maxSimultaneos: Number(process.env.GERADOR_ATE_MAX_SIMULTANEOS) || 3,

    // conversas novas por minuto (todas as pessoas): barra enxurrada
    maxConversasPorMinuto: Number(process.env.GERADOR_ATE_MAX_CONVERSAS_MIN) || 30
};
