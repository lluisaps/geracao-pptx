/**
 * Sobe o Gerador de ATE e o Diário de Horas (MOCK) como GUIAS lado a lado
 * no topo, numa tela só (a raiz), sem o portal:
 *
 *   node sites/diario-horas/simular.js [porta]
 *
 * Para o chat do ATE responder, defina GERADOR_ATE_DIR (e GERADOR_ATE_CLAUDE)
 * como em sites/gerador-ate/simular.js. Escuta só em 127.0.0.1, sem login.
 * O Diário não fala com o GLPI: os lançamentos ficam em memória.
 */
const express = require('express');

const app = express();
app.get('/api/session/status', (req, res) => res.json({ ativa: true, aviso: null }));

const sites = [require('./index')];
try { sites.unshift(require('../gerador-ate')); } catch (e) { console.warn('Gerador de ATE não carregou:', e.message); }
sites.forEach((s) => s.register(app));

// os dois bots como GUIAS, uma ao lado da outra no topo de cada bot (não é
// menu de escolha nem tela dividida). Cada bot fica carregado no seu iframe
// e a troca de guia só mostra/esconde: a conversa de cada um não se perde.
// As guias são postas no cabeçalho do próprio bot (mesma origem), entre a
// marca e os botões — o código dos sites não muda.
app.get('/', (req, res) => {
    const guias = sites.map((s) => ({ id: s.meta.id, nome: s.meta.nome, url: s.meta.url, marca: s.meta.marca || '' }));
    const json = JSON.stringify(guias).replace(/</g, '\\u003c');
    res.send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bots Yank (simulação)</title>
<script>if (top !== self) top.location.href = '/';</script>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#F7F6FD}
iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#fff}
iframe[hidden]{display:none}</style></head>
<body><div id="bots"></div>
<script>(function(){
  var GUIAS = ${json};
  var CSS = '.y-guias{display:flex;gap:2px;padding:3px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.10);margin:0 auto}' +
    '.y-guias button{font:inherit;font-size:13.5px;border:0;background:transparent;color:#CFCBEA;padding:6px 14px 6px 7px;border-radius:9px;cursor:pointer;white-space:nowrap;' +
      'display:inline-flex;align-items:center;gap:9px;transition:background .15s ease,color .15s ease}' +
    '.y-guias button:hover{color:#fff;background:rgba(255,255,255,.07)}' +
    '.y-guias button[aria-selected=true]{background:#fff;color:#17123A;font-weight:600}' +
    '.y-guias button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '.y-guias button > span{flex:none}' +
    '@media (max-width:760px){.y-guias button{padding:6px 7px}.y-guias button .n{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}}' +
    /* com as guias, o nome do bot já está nelas: a marca do cabeçalho fica só com a logo */
    '.y-com-guias .marca-topo > span:last-child,.y-com-guias .marca > span:last-child{display:none}';
  var bots = document.getElementById('bots'), frames = {};
  var ativa = (location.hash.slice(1) && GUIAS.some(function(g){ return g.id === location.hash.slice(1); })) ? location.hash.slice(1)
    : (localStorage.getItem('bots-guia') || GUIAS[0].id);

  function abrir(id){
    if (!frames[id]) id = GUIAS[0].id;
    ativa = id; localStorage.setItem('bots-guia', id); history.replaceState(null, '', '#' + id);
    GUIAS.forEach(function(g){ frames[g.id].hidden = g.id !== id; marcar(frames[g.id]); });
    document.title = GUIAS.filter(function(g){ return g.id === id; })[0].nome;
  }
  function marcar(f){
    try { f.contentDocument.querySelectorAll('.y-guias button').forEach(function(b){ b.setAttribute('aria-selected', b.dataset.id === ativa); }); } catch (e) {}
  }
  function porGuias(f){
    var d; try { d = f.contentDocument; } catch (e) { return; }
    if (!d || d.querySelector('.y-guias')) return;
    var topo = d.querySelector('.header-nav, header.topo, header');
    if (!topo) return;
    var st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
    var nav = d.createElement('nav'); nav.className = 'y-guias'; nav.setAttribute('role', 'tablist');
    GUIAS.forEach(function(g){
      var b = d.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.id = g.id;
      b.innerHTML = g.marca + '<span class="n"></span>'; b.querySelector('.n').textContent = g.nome;
      b.onclick = function(){ abrir(g.id); };
      nav.appendChild(b);
    });
    // entre a marca (1º filho) e os botões (último)
    topo.insertBefore(nav, topo.children[1] || null);
    d.body.classList.add('y-com-guias');
    marcar(f);
  }
  GUIAS.forEach(function(g){
    var f = document.createElement('iframe'); f.src = g.url; f.title = g.nome; f.hidden = true;
    f.addEventListener('load', function(){ porGuias(f); });
    frames[g.id] = f; bots.appendChild(f);
  });
  abrir(ativa);
})();</script></body></html>`);
});

const porta = Number(process.argv[2]) || 4790;
app.listen(porta, '127.0.0.1', () => {
    console.log(`Os bots, em guias, em http://127.0.0.1:${porta}/`);
    sites.forEach((s) => console.log(`  ${s.meta.nome}: http://127.0.0.1:${porta}${s.meta.url}`));
});
