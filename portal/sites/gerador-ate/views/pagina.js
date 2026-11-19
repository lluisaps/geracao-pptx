const { embedQuerySuffix } = require('../../../config/embedMode');
const { getGlobalScripts } = require('../../../core/globalScripts');
const carregamento = require('./carregamento');

// estilo da página: views/tema.js (escuro, roxo e azul)
const { STYLES, TEMA, ICONE } = require('./tema');

const SCRIPT = `
(function(){
  var BASE = '/gerador-ate/api';
  var $ = function(id){ return document.getElementById(id); };
  var conversa = null, ocupado = false;
  var ICONE_AV = ${JSON.stringify(ICONE)};

  function esc(t){ return t.replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function inline(t){
    return esc(t).replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>').replace(/\`([^\`]+)\`/g, '<code>$1</code>');
  }
  // markdown enxuto: parágrafos, listas, tabelas, títulos, negrito, código
  function md(texto){
    var linhas = texto.split('\\n'), html = '', lista = null, tabela = null, bloco = null;
    function fecha(){ if (lista){ html += '</' + lista + '>'; lista = null; } if (tabela){ html += '</table>'; tabela = null; } }
    linhas.forEach(function(l){
      var t = l.trim();
      // bloco de código/fórmula entre crases triplas
      if (/^\`\`\`/.test(t)) {
        if (bloco === null) { fecha(); bloco = []; }
        else { html += '<pre class="formula">' + esc(bloco.join('\\n')) + '</pre>'; bloco = null; }
        return;
      }
      if (bloco !== null) { bloco.push(l); return; }
      if (/^\\|.*\\|$/.test(t)) {
        if (/^\\|[\\s:|-]+\\|$/.test(t)) return;
        if (lista){ html += '</' + lista + '>'; lista = null; }
        var cel = t.slice(1, -1).split('|').map(function(c){ return inline(c.trim()); });
        if (!tabela){ tabela = true; html += '<table><tr><th>' + cel.join('</th><th>') + '</th></tr>'; }
        else html += '<tr>' + cel.map(function(c){
          // número, percentual ou valor em R$ alinha à direita
          return /^(?:<strong>)?(?:R\\$\\s*)?[\\d.,]+\\s*%?(?:<\\/strong>)?$/.test(c) ? '<td class="num">' + c + '</td>' : '<td>' + c + '</td>';
        }).join('') + '</tr>';
        return;
      }
      var m;
      if ((m = t.match(/^[-*]\\s+(.*)/))) { if (tabela){ html += '</table>'; tabela = null; } if (lista !== 'ul'){ fecha(); html += '<ul>'; lista = 'ul'; } html += '<li>' + inline(m[1]) + '</li>'; return; }
      if ((m = t.match(/^\\d+[.)]\\s+(.*)/))) { if (tabela){ html += '</table>'; tabela = null; } if (lista !== 'ol'){ fecha(); html += '<ol>'; lista = 'ol'; } html += '<li>' + inline(m[1]) + '</li>'; return; }
      fecha();
      if (!t) return;
      if ((m = t.match(/^#{1,4}\\s+(.*)/))) { html += '<h4>' + inline(m[1]) + '</h4>'; return; }
      html += '<p>' + inline(t) + '</p>';
    });
    fecha();
    return html;
  }

  function rolar(){ var m = $('mensagens'); m.scrollTop = m.scrollHeight; }
  function bolha(quem){
    var bv = $('boasvindas'); if (bv) bv.remove();
    var d = document.createElement('div'); d.className = 'msg ' + quem;
    var av = document.createElement('div'); av.className = 'av'; if (quem === 'voce') av.textContent = 'Eu'; else av.innerHTML = ICONE_AV;
    var b = document.createElement('div'); b.className = 'balao';
    d.appendChild(av); d.appendChild(b); $('mensagens').appendChild(d); rolar();
    return b;
  }

  // marcação do agente na última linha: <<opcoes: A | B>> ou <<valor: rótulo>>
  var RE_MARCA = /\\n?\\s*<<\\s*(opcoes|valor)\\s*:\\s*([^>]*)>>\\s*$/i;
  function separar(t){
    var m = t.match(RE_MARCA);
    if (m) return { texto: t.slice(0, m.index), tipo: m[1].toLowerCase(), conteudo: m[2].trim() };
    return { texto: t.replace(/<<[^>]*$/, ''), tipo: null };   // marcação ainda chegando
  }

  function controles(b, tipo, conteudo){
    var box = document.createElement('div'); box.className = 'opcoes';
    var travar = function(){ box.querySelectorAll('button,input').forEach(function(x){ x.disabled = true; }); };
    if (tipo === 'opcoes') {
      (Array.isArray(conteudo) ? conteudo : conteudo.split('|')).map(function(o){ return o.trim(); }).filter(Boolean).slice(0, 4)
        .forEach(function(o){
          var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = o;
          bt.onclick = function(){ if (ocupado) return; travar(); enviar(o); };
          box.appendChild(bt);
        });
    } else if (tipo === 'valor') {
      var lb = document.createElement('label'); lb.textContent = conteudo;
      var inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.placeholder = 'ex.: 3';
      var ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Enviar';
      var nao = document.createElement('button'); nao.type = 'button'; nao.textContent = 'Não tenho ainda';
      var mandar = function(){ var v = inp.value.trim(); if (!v || ocupado) return; travar(); enviar(conteudo + ': ' + v); };
      ok.onclick = mandar;
      inp.onkeydown = function(e){ if (e.key === 'Enter') { e.preventDefault(); mandar(); } };
      nao.onclick = function(){ if (ocupado) return; travar(); enviar(conteudo + ': a confirmar (não tenho ainda)'); };
      box.appendChild(lb); box.appendChild(inp); box.appendChild(ok); box.appendChild(nao);
    }
    if (box.childNodes.length) b.appendChild(box);
  }

  var ROTULOS = { cliente: 'Cliente', trimestre: 'Trimestre', competencia: 'Competência', robo: 'Robô',
                  minutos_por_item: 'Tempo manual', custo_hora: 'Custo/hora' };
  function mostrarFicha(f){
    var dl = $('ficha-campos'); dl.innerHTML = '';
    var val = {
      cliente: f.cliente, trimestre: f.ini ? (f.ini + ' a ' + f.fim) : null, competencia: f.competencia, robo: f.robo,
      minutos_por_item: ('minutos_por_item' in f) ? (f.minutos_por_item == null ? 'a confirmar' : String(f.minutos_por_item).replace('.', ',') + ' min/item') : null,
      custo_hora: ('custo_hora' in f) ? (f.custo_hora == null ? 'a confirmar' : 'R$ ' + String(f.custo_hora).replace('.', ',') + '/h') : null
    };
    Object.keys(ROTULOS).forEach(function(k){
      if (!val[k] && (k === 'competencia' || k === 'robo')) return;
      var dt = document.createElement('dt'); dt.textContent = ROTULOS[k];
      var dd = document.createElement('dd'); dd.textContent = val[k] || 'falta'; if (!val[k]) dd.className = 'falta';
      dl.appendChild(dt); dl.appendChild(dd);
    });
    $('ficha').style.display = 'block';
  }

  function mostrarSlides(ev){
    if (!ev.arquivo) return;
    $('painel-vazio').style.display = 'none';
    var a = $('baixar'); a.style.display = 'inline-block';
    a.href = BASE + '/conversas/' + conversa + '/download?v=' + ev.versao;
    a.textContent = '⬇ Baixar ' + ev.arquivo;
    $('painel-sub').textContent = ev.slides.length + ' slides';
    var box = $('slides'); box.innerHTML = '';
    ev.slides.forEach(function(nome, i){
      var f = document.createElement('figure');
      var img = document.createElement('img');
      img.src = BASE + '/conversas/' + conversa + '/slides/' + encodeURIComponent(nome) + '?v=' + ev.versao;
      img.alt = 'Slide ' + (i + 1);
      img.onclick = function(){ $('zoom-img').src = img.src; $('zoom').style.display = 'flex'; };
      var c = document.createElement('figcaption'); c.textContent = 'Slide ' + (i + 1);
      f.appendChild(img); f.appendChild(c); box.appendChild(f);
    });
  }

  async function garantirConversa(){
    if (conversa) return;
    var r = await fetch(BASE + '/conversas', { method: 'POST', credentials: 'same-origin' });
    var j = await r.json();
    if (!r.ok) throw new Error(j.erro || 'não consegui abrir a conversa');
    conversa = j.id;
  }

  async function enviar(texto){
    texto = texto.trim(); if (!texto || ocupado) return;
    ocupado = true; $('enviar').disabled = true; $('texto').value = ''; ajustar();
    bolha('voce').textContent = texto;
    var b = bolha('agente');
    var corpo = '', opcoesProntas = null, fonteRapida;
    var conteudo = document.createElement('div');
    conteudo.innerHTML = '<span class="digitando">…</span>';
    b.appendChild(conteudo);
    var car = window.YCarregador.criar(b);
    try {
      await garantirConversa();
      var r = await fetch(BASE + '/conversas/' + conversa + '/mensagens', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: texto }) });
      if (!r.ok || !r.body) { var j = await r.json().catch(function(){ return {}; }); throw new Error(j.erro || ('HTTP ' + r.status)); }
      var leitor = r.body.getReader(), dec = new TextDecoder(), resto = '';
      var desenhar = function(final){
        var partes = separar(corpo);
        conteudo.innerHTML = md(partes.texto);
        var velho = b.querySelector('.extras'); if (velho) velho.remove();
        if (final) {
          var ex = document.createElement('div'); ex.className = 'extras';
          if (partes.tipo) controles(ex, partes.tipo, partes.conteudo);
          else if (opcoesProntas) controles(ex, 'opcoes', opcoesProntas);
          if (fonteRapida !== undefined) {
            var r = document.createElement('div'); r.className = 'rapida';
            r.textContent = fonteRapida === 'regras do chat'
              ? '⚡ regra do chat — sem consumir tokens'
              : '⚡ resposta instantânea da base' + (fonteRapida ? ' (' + fonteRapida + ')' : '') + ' — sem consumir tokens';
            ex.appendChild(r);
          }
          b.appendChild(ex);
        }
        car.reancorar();
        rolar();
      };
      while (true) {
        var p = await leitor.read(); if (p.done) break;
        resto += dec.decode(p.value, { stream: true });
        var linhas = resto.split('\\n'); resto = linhas.pop();
        linhas.forEach(function(l){
          if (!l.trim()) return;
          var ev = JSON.parse(l);
          if (ev.tipo === 'texto') { corpo += ev.texto; desenhar(false); }
          else if (ev.tipo === 'ferramenta') {
            car.etapa(ev.rotulo);
            if (ev.rotulo.indexOf('Gerando a apresenta') >= 0) window.YCarregador.esqueleto(true);
          }
          else if (ev.tipo === 'slides') { window.YCarregador.esqueleto(false); mostrarSlides(ev); }
          else if (ev.tipo === 'opcoes') opcoesProntas = ev.opcoes;
          else if (ev.tipo === 'rapida') fonteRapida = ev.fonte;
          else if (ev.tipo === 'ficha') mostrarFicha(ev.ficha);
          else if (ev.tipo === 'substituir') { corpo = ev.texto; desenhar(false); }
          else if (ev.tipo === 'aviso') { corpo += (corpo ? '\\n\\n' : '') + ev.texto; }
          else if (ev.tipo === 'erro') { corpo += '\\n\\n**Erro:** ' + ev.erro; }
        });
      }
      var selo = car.concluir();
      if (selo) b.insertBefore(selo, b.firstChild);
      window.YCarregador.esqueleto(false);
      desenhar(true);
    } catch (e) {
      var seloE = car.falhar();
      if (seloE) b.insertBefore(seloE, b.firstChild);
      window.YCarregador.esqueleto(false);
      corpo += '\\n\\n**Erro:** ' + e.message; desenhar(true);
    } finally {
      ocupado = false; $('enviar').disabled = false; $('texto').focus();
    }
  }

  function ajustar(){ var t = $('texto'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 180) + 'px'; }
  $('texto').addEventListener('input', ajustar);
  $('texto').addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(this.value); } });
  $('enviar').addEventListener('click', function(){ enviar($('texto').value); });
  document.querySelectorAll('.sugestoes button').forEach(function(btn){
    btn.addEventListener('click', function(){
      if (btn.dataset.enviar) return enviar(btn.dataset.texto);
      // "Começar um ATE": modelo para completar, cursor depois de "ATE da "
      var t = $('texto'); t.value = btn.dataset.texto; ajustar(); t.focus();
      var pos = t.value.indexOf(',');
      t.setSelectionRange(pos, pos);
    });
  });
  $('nova').addEventListener('click', function(){ if (!ocupado) location.reload(); });
  $('zoom').addEventListener('click', function(){ this.style.display = 'none'; });
  window.geradorAte = { enviar: enviar };
  window.YCarregador.vinheta();
})();
`;

function paginaGerador(opts) {
    const embed = !!(opts && opts.embed);
    const sufixo = embedQuerySuffix(embed);
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Gerador de ATE - Yank Solutions</title>
<style>${STYLES}${carregamento.CSS}${TEMA}</style>
<script>window.__yInicio = Date.now();</script>
</head>
<body class="${embed ? 'embed' : ''}">
${carregamento.VINHETA}
<div class="header-nav">
  <div class="marca-topo"><i>${ICONE}</i><span>Gerador de ATE</span></div>
  <div class="nav-acoes">
    <a class="home-button" href="/${sufixo}">&larr; Menu Principal</a>
    <button class="home-button" id="nova" type="button">＋ Nova conversa</button>
  </div>
</div>
<div class="app">
  <section class="chat">
    <div class="mensagens" id="mensagens">
      <div class="boasvindas" id="boasvindas">
        <div class="selo">Assistente de apresentações</div>
        <h1>Monte o ATE do trimestre<br><span>conversando</span></h1>
        <p>Converse com o agente: diga o cliente e o trimestre, responda o que ele perguntar e peça ajustes.<br>
        Ele consulta planilha, banco, GLPI e o Oráculo (só leitura), e gera no modelo oficial.</p>
        <div class="sugestoes">
          <button type="button" data-texto="ATE da , abril a junho de 2026. Tempo manual  min por item, custo/hora R$ ">Começar um ATE</button>
          <button type="button" data-enviar="1" data-texto="Quais slides o ATE tem?">⚡ Quais slides o ATE tem?</button>
          <button type="button" data-enviar="1" data-texto="O que você precisa de mim?">⚡ O que você precisa de mim?</button>
          <button type="button" data-enviar="1" data-texto="De onde vem a disponibilidade?">⚡ De onde vem a disponibilidade?</button>
        </div>
      </div>
    </div>
    <div class="entrada">
      <div class="caixa">
        <textarea id="texto" rows="1" placeholder="Escreva para o agente… (Enter envia, Shift+Enter quebra linha)"></textarea>
        <button id="enviar" type="button">Enviar <span aria-hidden="true">➜</span></button>
      </div>
      <div class="nota">O agente pode errar: confira os números na conferência antes de mandar ao cliente.</div>
    </div>
  </section>
  <aside class="painel">
    <div class="ficha" id="ficha" style="display:none">
      <h3>Ficha do pedido <span style="font-weight:400">(lida das suas mensagens)</span></h3>
      <dl id="ficha-campos"></dl>
    </div>
    <h2>Apresentação</h2>
    <div class="vazio" id="painel-sub"></div>
    <p class="vazio" id="painel-vazio">Quando o agente gerar o ATE, os slides aparecem aqui com o botão de baixar.</p>
    <a class="baixar" id="baixar" href="#" style="display:none">⬇ Baixar</a>
    ${carregamento.ESQUELETO}
    <div class="slides" id="slides"></div>
  </aside>
</div>
<div class="zoom" id="zoom"><img id="zoom-img" alt="Slide ampliado"></div>
${getGlobalScripts()}
<script>${carregamento.JS}</script>
<script>${SCRIPT}</script>
</body>
</html>`;
}

module.exports = { paginaGerador };
