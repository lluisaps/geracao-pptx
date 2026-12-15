module.exports = {
    meta: {
        id: 'diario-horas',
        permissao: 8,
        nome: 'Diário de Horas',
        icone: '⏱️',
        cor: 'purple',
        url: '/diario-horas',
        // logo pronta (ladrilho + glifo), para as guias do topo
        marca: require('./views/pagina').MARCA
    },
    register(app) {
        app.use('/diario-horas', require('./routes'));
    }
};
