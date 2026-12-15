const { embedQuerySuffix } = require('../../../config/embedMode');
const { getGlobalScripts } = require('../../../core/globalScripts');
const carregamento = require('./carregamento');

// estilo da página: views/tema.js (escuro, roxo e azul)
const { STYLES, TEMA, ICONE } = require('./tema');

// ícones de linha, na cor do texto
const ic = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 16}" height="${w || 16}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
    voltar: ic('<path d="M15 18l-6-6 6-6"/>'),
    mais: ic('<path d="M12 5v14M5 12h14"/>'),
    slides: ic('<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    enviar: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 17),
    comecar: ic('<rect x="4" y="5" width="16" height="13" rx="2"/><path d="M8 14v-2M12 14v-4M16 14v-6"/>'),
    raio: ic('<path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z"/>', 15)
};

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
      (Array.isArray(conteudo) ? conteudo : conteudo.split('|')).map(function(o){ return o.trim(); }).filter(Boolean).slice(0, 10)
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
      // tempo e custo nunca ficam vazios: sem o dado do cliente entra a estimativa (referência base)
      minutos_por_item: (('minutos_por_item' in f) && f.minutos_por_item != null) ? String(f.minutos_por_item).replace('.', ',') + ' min/item' : 'estimativa',
      custo_hora: (('custo_hora' in f) && f.custo_hora != null) ? 'R$ ' + String(f.custo_hora).replace('.', ',') + '/h' : 'estimativa'
    };
    Object.keys(ROTULOS).forEach(function(k){
      if (!val[k] && (k === 'competencia' || k === 'robo')) return;
      var dt = document.createElement('dt'); dt.textContent = ROTULOS[k];
      var dd = document.createElement('dd'); dd.textContent = val[k] || 'falta'; if (!val[k]) dd.className = 'falta';
      dl.appendChild(dt); dl.appendChild(dd);
    });
    $('ficha').style.display = 'block';
  }

  // o painel fica escondido até o agente começar a gerar o ATE
  function ligarPainel(){
    if (document.body.classList.contains('com-painel')) return;
    document.body.classList.add('com-painel');
    sincronizarPainel();
  }

  function mostrarSlides(ev){
    if (!ev.arquivo) return;
    ligarPainel();
    $('painel-vazio').style.display = 'none';
    var a = $('baixar'); a.style.display = 'inline-block';
    a.href = BASE + '/conversas/' + conversa + '/download?v=' + ev.versao;
    a.textContent = '⬇ Baixar ' + ev.arquivo;
    $('painel-sub').textContent = ev.slides.length + ' slides';
    var box = $('slides'); box.innerHTML = '';
    ev.slides.forEach(function(nome, i){
      var f = document.createElement('figure');
      var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'slide-btn';
      bt.setAttribute('aria-label', 'Ampliar slide ' + (i + 1));
      var img = document.createElement('img');
      img.src = BASE + '/conversas/' + conversa + '/slides/' + encodeURIComponent(nome) + '?v=' + ev.versao;
      img.alt = 'Slide ' + (i + 1) + ' de ' + ev.slides.length;
      bt.onclick = function(){ abrirZoom(img.src, img.alt, bt); };
      bt.appendChild(img);
      var c = document.createElement('figcaption'); c.textContent = 'Slide ' + (i + 1);
      f.appendChild(bt); f.appendChild(c); box.appendChild(f);
    });
    $('contagem').textContent = ev.slides.length;
    $('ver-slides').setAttribute('aria-label', 'Ver slides (' + ev.slides.length + ')');
    avisar('Apresentação pronta: ' + ev.slides.length + ' slides.' + (estreita() ? ' Toque em Slides para ver.' : ''));
  }

  // ----- gaveta de slides (tablet e celular) e zoom acessível
  function estreita(){ return window.matchMedia('(max-width:900px)').matches; }
  function avisar(t){ var a = $('aviso-sr'); a.textContent = ''; setTimeout(function(){ a.textContent = t; }, 50); }
  var focoAntes = null;
  function painel(abrir){
    var p = $('painel');
    p.classList.toggle('aberto', abrir); $('veu').classList.toggle('aberto', abrir);
    $('ver-slides').setAttribute('aria-expanded', abrir ? 'true' : 'false');
    if (estreita()) p.setAttribute('aria-hidden', abrir ? 'false' : 'true'); else p.removeAttribute('aria-hidden');
    if (abrir) { focoAntes = document.activeElement; $('fechar-painel').focus(); }
    else if (focoAntes) { focoAntes.focus(); focoAntes = null; }
  }
  function sincronizarPainel(){
    var p = $('painel');
    if (!estreita()) { p.classList.remove('aberto'); $('veu').classList.remove('aberto'); p.removeAttribute('aria-hidden'); }
    else if (!p.classList.contains('aberto')) p.setAttribute('aria-hidden', 'true');
  }
  var focoZoom = null;
  function abrirZoom(src, alt, origem){
    focoZoom = origem; $('zoom-img').src = src; $('zoom-img').alt = alt;
    $('zoom').style.display = 'flex'; $('zoom-fechar').focus();
  }
  function fecharZoom(){ $('zoom').style.display = 'none'; if (focoZoom) { focoZoom.focus(); focoZoom = null; } }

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
    var b = bolha('agente'); b.setAttribute('aria-busy', 'true');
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
            if (ev.rotulo.indexOf('Gerando a apresenta') >= 0) { ligarPainel(); window.YCarregador.esqueleto(true); }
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
      b.setAttribute('aria-busy', 'false');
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
  $('zoom').addEventListener('click', function(e){ if (e.target !== $('zoom-img')) fecharZoom(); });
  $('zoom-fechar').addEventListener('click', fecharZoom);
  $('ver-slides').addEventListener('click', function(){ painel(!$('painel').classList.contains('aberto')); });
  $('fechar-painel').addEventListener('click', function(){ painel(false); });
  $('veu').addEventListener('click', function(){ painel(false); });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    if ($('zoom').style.display === 'flex') fecharZoom();
    else if ($('painel').classList.contains('aberto')) painel(false);
  });
  window.matchMedia('(max-width:900px)').addEventListener('change', sincronizarPainel);
  sincronizarPainel();
  // no celular a dica do Enter não cabe numa linha (e não há Shift no teclado de toque)
  if (window.matchMedia('(max-width:560px), (pointer:coarse)').matches) $('texto').placeholder = 'Escreva para o agente…';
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
    <button class="home-button ver-slides" id="ver-slides" type="button" aria-controls="painel" aria-expanded="false" aria-label="Ver slides">
      ${I.slides}<span class="rotulo">Slides</span><span class="contagem" id="contagem"></span></button>
    <a class="home-button" href="/${sufixo}" aria-label="Voltar ao menu principal">${I.voltar}<span class="rotulo">Menu principal</span></a>
    <button class="home-button" id="nova" type="button" aria-label="Nova conversa">${I.mais}<span class="rotulo">Nova conversa</span></button>
  </div>
</div>
<main class="app">
  <section class="chat" aria-label="Conversa com o agente">
    <div class="mensagens" id="mensagens" role="log" aria-live="polite" aria-relevant="additions">
      <div class="boasvindas" id="boasvindas">
        <div class="selo" aria-hidden="true">${ICONE}</div>
        <h1>Qual ATE vamos montar?</h1>
        <p>Diga o cliente e o trimestre. Eu busco os números no banco, no GLPI e no Oráculo, só para leitura, mostro tudo para você conferir e gero no modelo oficial.</p>
        <div class="sugestoes">
          <button type="button" data-texto="ATE da , abril a junho de 2026. Tempo manual  min por item, custo/hora R$ "><span class="ic">${I.comecar}</span>Começar um ATE<span class="dica-s">preenche o pedido para você completar</span></button>
          <button type="button" data-enviar="1" data-texto="Quais slides o ATE tem?"><span class="ic ja">${I.raio}</span>Quais slides o ATE tem?<span class="dica-s">resposta na hora</span></button>
          <button type="button" data-enviar="1" data-texto="O que você precisa de mim?"><span class="ic ja">${I.raio}</span>O que você precisa de mim?<span class="dica-s">resposta na hora</span></button>
          <button type="button" data-enviar="1" data-texto="De onde vem a disponibilidade?"><span class="ic ja">${I.raio}</span>De onde vem a disponibilidade?<span class="dica-s">resposta na hora</span></button>
        </div>
      </div>
    </div>
    <div class="entrada">
      <div class="caixa">
        <label for="texto" class="sr">Mensagem para o agente</label>
        <textarea id="texto" rows="1" placeholder="Escreva para o agente… (Enter envia, Shift+Enter quebra linha)" aria-describedby="nota-agente"></textarea>
        <button id="enviar" type="button" aria-label="Enviar mensagem"><span class="txt">Enviar</span>${I.enviar}</button>
      </div>
      <div class="nota" id="nota-agente">O agente pode errar: confira os números na conferência antes de mandar ao cliente.</div>
    </div>
  </section>
  <aside class="painel" id="painel" aria-label="Apresentação gerada">
    <button class="fechar-painel" id="fechar-painel" type="button" aria-label="Fechar slides">✕</button>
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
</main>
<div class="veu" id="veu" aria-hidden="true"></div>
<div class="zoom" id="zoom" role="dialog" aria-modal="true" aria-label="Slide ampliado">
  <button class="zoom-fechar" id="zoom-fechar" type="button" aria-label="Fechar slide ampliado">✕</button>
  <img id="zoom-img" alt="Slide ampliado">
</div>
<div class="sr" id="aviso-sr" aria-live="assertive"></div>
${getGlobalScripts()}
<script>${carregamento.JS}</script>
<script>${SCRIPT}</script>
</body>
</html>`;
}

module.exports = { paginaGerador };
