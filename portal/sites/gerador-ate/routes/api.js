const express = require('express');
const router = express.Router();
const ex = require('../services/execucao');
const agente = require('../services/agente');
const rapidas = require('../services/rapidas');
const cfg = require('../config');

// cabeçalhos de segurança em toda resposta da API
router.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' });
    next();
});
router.use(express.json({ limit: '64kb' }));

/**
 * Erro de entrada (validação, limite) volta com a mensagem, que é escrita
 * para a pessoa. Qualquer outro erro vai SÓ para o log: a resposta é
 * genérica, sem mensagem interna, caminho ou stack (pentest de 16/11/2026).
 */
function responderErro(res, err, onde) {
    if (err instanceof ex.ErroDeEntrada) return res.status(err.status || 400).json({ erro: err.message });
    console.error(`[gerador-ate] ${onde}`, err);
    return res.status(500).json({ erro: 'Algo deu errado. Tente de novo; se repetir, avise quem mantém o gerador.' });
}
function textoDoErro(err) {
    if (err instanceof ex.ErroDeEntrada) return err.message;
    console.error('[gerador-ate] mensagem', err);
    return 'Algo deu errado ao processar esta mensagem. Tente de novo; se repetir, avise quem mantém o gerador.';
}

// nova conversa = nova pasta de trabalho + nova sessão do agente
router.post('/conversas', (req, res) => {
    try {
        res.json({ id: agente.novaConversa(req.acpUser && req.acpUser.id) });
    } catch (err) {
        responderErro(res, err, 'conversas');
    }
});

// mensagem: a resposta volta em pedaços (uma linha JSON por evento)
router.post('/conversas/:id/mensagens', async (req, res) => {
    let aberto = false;
    const enviarLinha = (ev) => {
        if (!aberto) {
            res.status(200).set({
                'Content-Type': 'application/x-ndjson; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Accel-Buffering': 'no'
            });
            res.flushHeaders();
            aberto = true;
        }
        res.write(JSON.stringify(ev) + '\n');
    };
    try {
        const id = req.params.id;
        const texto = String((req.body && req.body.texto) || '');
        ex.exigirDono(id, req.acpUser);
        // tamanho ANTES das regex: texto gigante não chega a elas
        if (texto.length > cfg.limiteMensagem) throw new ex.ErroDeEntrada('Mensagem longa demais.');

        // 1. pergunta de "como funciona": sai da base por regex, sem token
        const rapida = rapidas.responder(texto);
        if (rapida) {
            enviarLinha({ tipo: 'texto', texto: rapida.texto });
            if (rapida.opcoes) enviarLinha({ tipo: 'opcoes', opcoes: rapida.opcoes });
            enviarLinha({ tipo: 'rapida', fonte: rapida.fonte || null });
            enviarLinha({ tipo: 'fim' });
            return res.end();
        }

        // 2. porteiro: fora do escopo de ATE ou pedido de segredo não chega
        //    ao agente (resposta fixa, sem token)
        const barrada = rapidas.porteiro(texto, agente.sessaoIniciada(id));
        if (barrada) {
            enviarLinha({ tipo: 'texto', texto: barrada.texto });
            if (barrada.opcoes) enviarLinha({ tipo: 'opcoes', opcoes: barrada.opcoes });
            enviarLinha({ tipo: 'rapida', fonte: barrada.fonte });
            enviarLinha({ tipo: 'fim' });
            return res.end();
        }

        // 3. campos do pedido lidos por regex: ficha na tela + cabeçalho
        //    padronizado na frente da mensagem do agente
        let paraAgente = texto;
        const campos = rapidas.extrairCampos(texto);
        if (Object.keys(campos).length) {
            enviarLinha({ tipo: 'ficha', ficha: ex.mesclarFicha(id, campos) });
            paraAgente = `[Campos lidos da mensagem: ${rapidas.cabecalho(campos)}]\n\n${texto}`;
        }
        await agente.enviar(id, paraAgente, enviarLinha);
        res.end();
    } catch (err) {
        if (!aberto) return responderErro(res, err, 'mensagem');
        enviarLinha({ tipo: 'erro', erro: textoDoErro(err) });
        res.end();
    }
});

router.get('/conversas/:id/slides/:arquivo', (req, res) => {
    try {
        res.setHeader('Cache-Control', 'no-store');
        ex.exigirDono(req.params.id, req.acpUser);
        res.sendFile(ex.caminhoSlide(req.params.id, req.params.arquivo));
    } catch (err) {
        responderErro(res, err, 'slide');
    }
});

router.get('/conversas/:id/download', (req, res) => {
    try {
        ex.exigirDono(req.params.id, req.acpUser);
        const { caminho, nome } = ex.caminhoPptx(req.params.id);
        res.download(caminho, nome);
    } catch (err) {
        responderErro(res, err, 'download');
    }
});

// JSON malformado, corpo grande demais etc.: resposta curta em JSON, sem a
// página de erro padrão do Express (que mostra o stack fora de produção)
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error('[gerador-ate] api', err);
    res.status(status >= 400 && status < 600 ? status : 500)
        .json({ erro: status === 413 ? 'Mensagem grande demais.' : status < 500 ? 'Pedido inválido.' : 'Algo deu errado.' });
});

module.exports = router;
