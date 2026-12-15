const express = require('express');
const router = express.Router();
const { interpretar, validar, normalizar } = require('../services/interpretar');
const registro = require('../services/registro');

const LIMITE_TEXTO = 4000;

router.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' });
    next();
});
router.use(express.json({ limit: '32kb' }));

// as horas são de quem está logado no portal; na simulação, "local"
function pessoa(req) {
    return String((req.acpUser && req.acpUser.id) || 'local');
}

function semanaAtras() {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// lê a mensagem e devolve os lançamentos para o cartão de confirmação (não grava)
router.post('/interpretar', (req, res) => {
    const texto = String((req.body && req.body.texto) || '');
    if (texto.length > LIMITE_TEXTO) return res.status(400).json({ erro: 'Mensagem longa demais.' });
    res.json(interpretar(texto));
});

// grava (no mock) o que a pessoa confirmou no cartão — validado de novo aqui
router.post('/lancamentos', (req, res) => {
    const bruto = req.body && req.body.lancamento;
    const l = normalizar(bruto);
    const { faltando, avisos } = validar(l);
    if (faltando.length) return res.status(400).json({ erro: `Falta preencher: ${faltando.join(', ')}.`, faltando });
    if (l.minutos > 24 * 60) return res.status(400).json({ erro: 'Duração acima de 24 h não é aceita.' });
    if (avisos.includes('A data é no futuro.')) {
        return res.status(400).json({ erro: 'Não dá para lançar hora em data futura.' });
    }
    const item = registro.lancar(pessoa(req), l);
    res.json({ lancamento: item, mock: registro.MOCK, avisos });
});

router.get('/lancamentos', (req, res) => {
    res.json({ lancamentos: registro.listar(pessoa(req), semanaAtras()), mock: registro.MOCK });
});

router.delete('/lancamentos/:id', (req, res) => {
    const ok = registro.desfazer(pessoa(req), String(req.params.id));
    if (!ok) return res.status(404).json({ erro: 'Lançamento não encontrado.' });
    res.json({ ok: true });
});

module.exports = router;
