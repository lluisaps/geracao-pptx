const express = require('express');
const router = express.Router();
const { isEmbedRequest } = require('../../../config/embedMode');
const { pagina } = require('../views/pagina');

router.use('/api', require('./api'));
router.get('/', (req, res) => res.send(pagina({ embed: isEmbedRequest(req) })));

module.exports = router;
