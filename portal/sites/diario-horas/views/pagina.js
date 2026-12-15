const { embedQuerySuffix } = require('../../../config/embedMode');
const { getGlobalScripts } = require('../../../core/globalScripts');

// relógio com um arco de tempo preenchido (as horas do dia) — glifo branco
const ICONE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none">' +
    '<circle cx="12" cy="12.5" r="8.2" stroke="#fff" stroke-opacity=".5" stroke-width="1.8"/>' +
    '<path d="M12 4.3a8.2 8.2 0 0 1 7.9 10.4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M12 8.6v4.1l2.6 1.7" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="10" y="1.6" width="4" height="1.8" rx=".9" fill="#fff"/></svg>';

const MARCA = '<span style="display:inline-grid;place-items:center;width:22px;height:22px;border-radius:7px;' +
    'background:linear-gradient(140deg,#5AA2FF,#2E6BF0 55%,#4B4BE8)">' + ICONE.replace('width="18" height="18"', 'width="15" height="15"') + '</span>';

const ic = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 16}" height="${w || 16}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
    voltar: ic('<path d="M15 18l-6-6 6-6"/>'),
    mais: ic('<path d="M12 5v14M5 12h14"/>'),
    enviar: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 17),
    lancar: ic('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>'),
    duas: ic('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
    total: ic('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>')
};

const STYLES = `
:root{--tinta:#17123A;--tinta-2:#231B57;
  --cor:#2563EB;--cor-forte:#1D4FD0;--cor-suave:#EAF1FF;--cor-linha:#C5D8FF;
  --grad:linear-gradient(140deg,#5AA2FF 0%,#2E6BF0 55%,#4B4BE8 100%);
  --papel:#F4F5F9;--branco:#fff;--linha:#E3E3EC;--linha-forte:#CDCCDB;
  --texto:#17142E;--suave:#4F4C66;--fraco:#6E6B85;
  --ok:#0A7A55;--ok-suave:#E8F6F0;--alerta:#A35A00;--alerta-suave:#FFF5E5;--erro:#C42B2B;--erro-suave:#FDEEEE;
  --sombra:0 1px 2px rgba(23,18,58,.05);--raio:14px;--raio-p:10px;
  --fonte:'Segoe UI Variable Text','Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif;
  --fonte-titulo:'Segoe UI Variable Display','Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;height:100vh;height:100dvh;display:flex;flex-direction:column;color:var(--texto);background:var(--papel);
  font-family:var(--fonte);-webkit-font-smoothing:antialiased}
button,input,textarea{font:inherit;color:inherit}
::selection{background:rgba(37,99,235,.18)}
/* barra de topo (tinta) — a mesma do Gerador de ATE */
.topo{display:flex;align-items:center;gap:16px;padding:0 18px;height:58px;flex:none;background:var(--tinta);color:#fff;border-bottom:1px solid #0E0A26}
.marca{display:flex;align-items:center;gap:11px;font-family:var(--fonte-titulo);font-weight:600;font-size:15.5px;letter-spacing:-.01em;white-space:nowrap}
.ic{width:32px;height:32px;border-radius:9px;background:var(--grad);display:grid;place-items:center;flex:none;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 2px 8px rgba(46,107,240,.45)}
.acoes{display:flex;gap:6px;margin-left:auto}
.btn{display:inline-flex;align-items:center;gap:6px;border:1px solid transparent;background:transparent;border-radius:var(--raio-p);padding:7px 12px;cursor:pointer;
  text-decoration:none;color:#CFCBEA;font-size:13.5px;transition:background .15s ease,color .15s ease}
.btn:hover{color:#fff;background:rgba(255,255,255,.08)}
#limpar{border-color:rgba(255,255,255,.18);color:#fff}
.faixa{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;padding:7px 12px;background:var(--alerta-suave);color:#7A4300;border-bottom:1px solid #F1DDBB}
.faixa i{width:7px;height:7px;border-radius:50%;background:#E08A00;flex:none}
.corpo{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 360px}
.chat{display:flex;flex-direction:column;min-height:0;padding:0 28px 18px}
#mensagens{flex:1;overflow:auto;padding:32px 0 12px}
.msg,.boas,.entrada,.rodape{max-width:760px;width:100%;margin-left:auto;margin-right:auto}
.msg{display:flex;gap:12px;margin-top:0;margin-bottom:22px}
.msg.voce{flex-direction:row-reverse}
.av{width:30px;height:30px;border-radius:9px;flex:none;display:grid;place-items:center;background:var(--grad);font-size:11.5px;font-weight:700;color:#fff;margin-top:2px}
.av svg{width:16px;height:16px}
.msg.voce .av{background:#fff;color:var(--suave);border:1px solid var(--linha)}
.balao{background:#fff;border:1px solid var(--linha);border-radius:4px var(--raio) var(--raio) var(--raio);padding:13px 17px;box-shadow:var(--sombra);
  line-height:1.6;font-size:14.5px;min-width:0;max-width:100%}
.msg.voce .balao{background:var(--tinta-2);color:#F3F1FF;border:0;border-radius:var(--raio) 4px var(--raio) var(--raio);white-space:pre-wrap;box-shadow:none}
.balao p{margin:0 0 6px}.balao p:last-child{margin:0}
.balao strong{font-weight:650}
@keyframes entra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.cartao,.selo{animation:entra .22s ease}
/* abertura */
.boas{margin-top:7vh}
.boas .ic{width:48px;height:48px;border-radius:14px;margin-bottom:22px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 8px 20px rgba(46,107,240,.28)}
.boas .ic svg{width:26px;height:26px}
.boas h1{font-family:var(--fonte-titulo);font-size:40px;line-height:1.08;letter-spacing:-.025em;font-weight:650;margin:0 0 12px}
.boas p{color:var(--suave);margin:0;font-size:15.5px;line-height:1.6;max-width:56ch}
.chips{display:flex;flex-direction:column;margin-top:30px;border-top:1px solid var(--linha)}
.chip{display:flex;align-items:center;gap:12px;border:0;border-bottom:1px solid var(--linha);background:transparent;padding:14px 4px;font-size:14.5px;
  cursor:pointer;text-align:left;transition:background .15s ease,padding .15s ease}
.chip:hover{background:#fff;padding-left:12px}
.chip .ci{flex:none;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--cor-suave);color:var(--cor)}
.chip em{margin-left:auto;font-style:normal;font-size:12.5px;color:var(--fraco)}
/* entrada */
.entrada{display:flex;gap:10px;align-items:flex-end;background:#fff;border:1px solid var(--linha-forte);border-radius:var(--raio);padding:8px 8px 8px 16px;
  transition:border-color .15s ease,box-shadow .15s ease}
.entrada:focus-within{border-color:var(--cor);box-shadow:0 0 0 4px rgba(37,99,235,.12)}
.entrada textarea{flex:1;border:0;outline:0;resize:none;min-height:24px;max-height:140px;padding:9px 2px;background:transparent;font-size:15px}
.entrada textarea::placeholder{color:#8A879E}
.enviar{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:var(--raio-p);height:40px;padding:0 16px;background:var(--tinta);color:#fff;font-weight:600;cursor:pointer;transition:background .15s ease}
.enviar:hover{background:var(--cor)}
.enviar:disabled{background:#ECEBF2;color:var(--fraco);cursor:default}
.rodape{font-size:12px;color:var(--fraco);text-align:center;margin-top:8px}
/* cartão de lançamento: uma ficha de ponto */
.cartao{border:1px solid var(--linha);border-radius:var(--raio-p);margin:12px 0 4px;background:#fff;overflow:hidden}
.cartao h4{margin:0;padding:10px 14px;font-size:13px;font-weight:600;color:var(--suave);background:#F9F9FC;border-bottom:1px solid var(--linha);
  display:flex;justify-content:space-between}
.cartao .dentro{padding:14px}
.campos{display:grid;grid-template-columns:110px 160px 150px;gap:12px}
.campo label{display:block;font-size:12.5px;color:var(--fraco);margin-bottom:5px}
.campo input,.campo textarea{width:100%;border:1px solid var(--linha-forte);border-radius:8px;padding:8px 10px;background:#fff;outline:0;font-variant-numeric:tabular-nums}
.campo input:focus,.campo textarea:focus{border-color:var(--cor);box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.campo.falta input,.campo.falta textarea{border-color:#E9A3A3;background:var(--erro-suave)}
.campo.falta label{color:var(--erro)}
.campo.desc{grid-column:1/-1}.campo textarea{resize:vertical;min-height:58px}
.dur{display:flex;gap:6px;align-items:center;color:var(--fraco);font-size:13px}.dur input{width:58px}
.avisos{margin:12px 0 0;padding:9px 12px;list-style:none;font-size:13px;color:#7A4300;background:var(--alerta-suave);border-radius:8px}
.avisos li+li{margin-top:3px}
.botoes{display:flex;gap:8px;margin-top:14px}
.prim{border:0;border-radius:var(--raio-p);padding:9px 16px;background:var(--cor);color:#fff;font-weight:600;cursor:pointer;transition:background .15s ease}
.prim:hover{background:var(--cor-forte)}
.sec{border:1px solid var(--linha-forte);border-radius:var(--raio-p);padding:9px 14px;background:#fff;color:var(--suave);cursor:pointer}
.sec:hover{border-color:var(--fraco)}
.prim:disabled,.sec:disabled{opacity:.5;cursor:default}
.selo{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;border-radius:6px;padding:3px 9px;background:var(--ok-suave);color:var(--ok)}
.feito .dentro p{margin:8px 0 0}
.cartao.descartado .dentro{color:var(--fraco);font-size:13.5px}
.erro{color:var(--erro);font-size:13px;margin-top:8px}
/* painel */
.painel{background:#fff;border-left:1px solid var(--linha);padding:24px 22px;overflow:auto;min-height:0}
.painel h3{margin:0;font-family:var(--fonte-titulo);font-size:16px;font-weight:650;letter-spacing:-.01em}
.painel .sub{color:var(--fraco);font-size:13px;margin:2px 0 18px}
.total{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
.total b{font-family:var(--fonte-titulo);font-size:44px;line-height:1;font-weight:650;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--texto)}
.total span{color:var(--fraco);font-size:13.5px}
.semana{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end;height:92px;margin:18px 0 6px}
.semana .c{display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end}
.semana .b{width:100%;max-width:26px;border-radius:5px 5px 2px 2px;background:#E4E9F5;min-height:3px;transition:height .3s ease}
.semana .c.tem .b{background:var(--cor)}
.semana .c.hoje.tem .b{background:var(--tinta)}
.semana .d{font-size:11.5px;color:var(--fraco)}
.semana .c.hoje .d{color:var(--texto);font-weight:650}
.dia{font-size:13px;color:var(--suave);font-weight:600;margin:20px 0 8px;display:flex;justify-content:space-between;font-variant-numeric:tabular-nums}
.item{border-top:1px solid var(--linha);padding:10px 0;font-size:13.5px}
.item .l1{display:flex;justify-content:space-between;gap:8px;font-weight:600;font-variant-numeric:tabular-nums}
.item .l1 a{color:var(--cor);text-decoration:none}
.item .l2{color:var(--suave);margin-top:2px;word-break:break-word}
.item .l3{display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:12px;color:var(--fraco)}
.desfazer{border:0;background:none;color:var(--cor);cursor:pointer;font-size:12.5px;padding:2px 0}
.desfazer:hover{text-decoration:underline}
.vazio{color:var(--fraco);font-size:13.5px;line-height:1.55;padding:14px 0}
:focus-visible{outline:2px solid var(--cor);outline-offset:2px;border-radius:6px}
.topo :focus-visible{outline-color:#fff}
.entrada textarea:focus-visible{outline:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@media (max-width:1000px){.corpo{grid-template-columns:1fr;overflow:auto}.chat{min-height:70vh}.painel{border-left:0;border-top:1px solid var(--linha)}
  .campos{grid-template-columns:1fr 1fr}.rot{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}}
@media (max-width:560px){.topo{padding:0 10px;gap:8px;height:54px}.marca span{display:none}.chat{padding:0 14px 14px}
  .boas h1{font-size:27px}.chip em{display:none}.entrada textarea{font-size:16px}.enviar .txt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}}
@media (pointer:coarse){.chip,.btn,.prim,.sec{min-height:44px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const SCRIPT = `
(function(){
  var BASE = '/diario-horas/api';
  var $ = function(id){ return document.getElementById(id); };
  var ICONE = ${JSON.stringify(ICONE)};
  var ocupado = false;

  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function dur(min){ if (!min && min !== 0) return '—'; var h = Math.floor(min/60), m = min%60; return h ? (m ? h + 'h' + String(m).padStart(2,'0') : h + 'h') : m + ' min'; }
  function dataBR(iso){ if (!iso) return '—'; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function iso(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  var SEMANA = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  var SEM_CURTA = ['D','S','T','Q','Q','S','S'];
  function diaRotulo(x){
    var d = new Date(x + 'T00:00:00'), h = new Date(); h.setHours(0,0,0,0);
    var dif = Math.round((h - d) / 86400000);
    return dif === 0 ? 'Hoje' : dif === 1 ? 'Ontem' : SEMANA[d.getDay()].replace(/^./, function(c){ return c.toUpperCase(); }) + ', ' + dataBR(x).slice(0,5);
  }
  function rolar(){ var m = $('mensagens'); m.scrollTop = m.scrollHeight; }

  function bolha(quem, html){
    var bv = $('boas'); if (bv) bv.remove();
    var d = document.createElement('div'); d.className = 'msg ' + quem;
    var av = document.createElement('div'); av.className = 'av';
    if (quem === 'voce') av.textContent = 'Eu'; else av.innerHTML = ICONE;
    var b = document.createElement('div'); b.className = 'balao';
    if (quem === 'voce') b.textContent = html; else b.innerHTML = html;
    d.appendChild(av); d.appendChild(b); $('mensagens').appendChild(d); rolar();
    return b;
  }

  function api(metodo, url, corpo){
    return fetch(BASE + url, { method: metodo, headers: corpo ? {'Content-Type':'application/json'} : {}, body: corpo ? JSON.stringify(corpo) : undefined })
      .then(function(r){ return r.json().then(function(j){ if (!r.ok) throw new Error(j.erro || 'Não deu certo. Tente de novo.'); return j; }); });
  }

  // ------------------------------------------------------------ ficha de lançamento
  function cartao(l, n, total){
    var c = document.createElement('div'); c.className = 'cartao';
    var falta = function(campo){ return l.faltando.indexOf(campo) >= 0 ? ' falta' : ''; };
    var h = l.minutos ? Math.floor(l.minutos/60) : '', m = l.minutos ? l.minutos % 60 : '';
    c.innerHTML =
      '<h4><span>' + (total > 1 ? 'Lançamento ' + n + ' de ' + total : 'Lançamento') + '</span>' +
        (l.faltando.length ? '<span style="color:var(--erro)">falta ' + esc(l.faltando.join(', ')) + '</span>' : '') + '</h4>' +
      '<div class="dentro"><div class="campos">' +
        '<div class="campo' + falta('chamado') + '"><label>Chamado</label><input data-f="chamado" inputmode="numeric" placeholder="1234" value="' + esc(l.chamado || '') + '"></div>' +
        '<div class="campo' + falta('data') + '"><label>Data</label><input data-f="data" type="date" value="' + esc(l.data || '') + '"></div>' +
        '<div class="campo' + falta('duração') + '"><label>Duração</label><div class="dur"><input data-f="h" type="number" min="0" max="24" aria-label="horas" value="' + h + '">h<input data-f="m" type="number" min="0" max="59" step="5" aria-label="minutos" value="' + m + '">min</div></div>' +
        '<div class="campo desc' + falta('descrição') + '"><label>O que foi feito (vai na tarefa do chamado)</label><textarea data-f="descricao" maxlength="500" placeholder="Ex.: ajuste no login do portal">' + esc(l.descricao || '') + '</textarea></div>' +
      '</div>' +
      (l.avisos && l.avisos.length ? '<ul class="avisos">' + l.avisos.map(function(a){ return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="botoes"><button class="prim" type="button">Lançar horas</button><button class="sec" type="button">Descartar</button></div>' +
      '<div class="erro" hidden></div></div>';
    var v = function(f){ return c.querySelector('[data-f="' + f + '"]').value; };
    c.querySelector('.prim').onclick = function(){
      var btn = this; btn.disabled = true;
      var minutos = (Number(v('h')) || 0) * 60 + (Number(v('m')) || 0);
      api('POST', '/lancamentos', { lancamento: { chamado: v('chamado'), data: v('data'), minutos: minutos, descricao: v('descricao') } })
        .then(function(r){
          var x = r.lancamento;
          c.className = 'cartao feito';
          c.innerHTML = '<div class="dentro"><span class="selo">✓ Horas lançadas' + (r.mock ? ' (teste)' : '') + '</span>' +
            '<p><strong>' + dur(x.minutos) + '</strong> no chamado <strong>#' + esc(x.chamado) + '</strong>, ' + dataBR(x.data) + '. ' + esc(x.descricao) + '</p></div>';
          carregarPainel();
        })
        .catch(function(e){ btn.disabled = false; var er = c.querySelector('.erro'); er.hidden = false; er.textContent = e.message; });
    };
    c.querySelector('.sec').onclick = function(){
      c.className = 'cartao descartado';
      c.innerHTML = '<div class="dentro">Descartado. Nada foi lançado.</div>';
    };
    return c;
  }

  // ------------------------------------------------------------ conversa
  function enviar(texto){
    texto = (texto || '').trim();
    if (!texto || ocupado) return;
    ocupado = true; $('enviar').disabled = true;
    bolha('voce', texto);
    $('texto').value = ''; ajustar();
    api('POST', '/interpretar', { texto: texto })
      .then(function(r){
        if (r.tipo === 'resumo') {
          return api('GET', '/lancamentos').then(function(j){ resumo(j.lancamentos); });
        }
        if (r.tipo !== 'lancamentos') {
          bolha('bot', '<p>Não encontrei um lançamento nessa mensagem. Diga o <strong>chamado</strong>, quanto <strong>tempo</strong>, o <strong>dia</strong> e <strong>o que foi feito</strong>. Por exemplo:</p><p><em>2h no chamado 1234 ontem, ajuste no login do portal</em></p>');
          return;
        }
        var ls = r.lancamentos;
        var falta = ls.some(function(l){ return l.faltando.length; });
        var b = bolha('bot', '<p>' + (ls.length > 1 ? 'Montei ' + ls.length + ' lançamentos.' : 'Montei o lançamento.') +
          (falta ? ' Complete o que está marcado e lance.' : ' Confira e lance.') + '</p>');
        ls.forEach(function(l, i){ b.appendChild(cartao(l, i + 1, ls.length)); });
        rolar();
      })
      .catch(function(e){ bolha('bot', '<p class="erro">' + esc(e.message) + '</p>'); })
      .then(function(){ ocupado = false; $('enviar').disabled = false; $('texto').focus(); });
  }

  function resumo(ls){
    var hoje = iso(new Date());
    var deHoje = ls.filter(function(x){ return x.data === hoje; });
    var tHoje = deHoje.reduce(function(s, x){ return s + x.minutos; }, 0);
    var tSem = ls.reduce(function(s, x){ return s + x.minutos; }, 0);
    bolha('bot', '<p>Hoje você lançou <strong>' + dur(tHoje) + '</strong> (' + deHoje.length + ' lançamento' + (deHoje.length === 1 ? '' : 's') + '). Nos últimos 7 dias, <strong>' + dur(tSem) + '</strong>.</p><p>O detalhe dia a dia está no painel.</p>');
  }

  // ------------------------------------------------------------ painel
  function carregarPainel(){
    api('GET', '/lancamentos').then(function(j){
      var ls = j.lancamentos, el = $('lista');
      var total = ls.reduce(function(s, x){ return s + x.minutos; }, 0);
      $('total').textContent = total ? dur(total) : '0h';
      // barras dos últimos 7 dias (hoje à direita)
      var dias = [], max = 0, h0 = new Date(); h0.setHours(0,0,0,0);
      for (var i = 6; i >= 0; i--) {
        var d = new Date(h0); d.setDate(d.getDate() - i);
        var k = iso(d), t = ls.filter(function(x){ return x.data === k; }).reduce(function(s, x){ return s + x.minutos; }, 0);
        dias.push({ k: k, t: t, l: SEM_CURTA[d.getDay()], hoje: i === 0, nome: diaRotulo(k) }); max = Math.max(max, t);
      }
      var teto = Math.max(max, 8 * 60);   // escala mínima: um dia de 8 h
      $('semana').innerHTML = dias.map(function(x){
        return '<div class="c' + (x.t ? ' tem' : '') + (x.hoje ? ' hoje' : '') + '" title="' + esc(x.nome) + ': ' + dur(x.t) + '">' +
          '<div class="b" style="height:' + Math.max(3, Math.round(x.t / teto * 70)) + 'px"></div><span class="d">' + x.l + '</span></div>';
      }).join('');
      if (!ls.length) { el.innerHTML = '<div class="vazio">Nada lançado nos últimos 7 dias. Escreva o que você fez e eu monto o lançamento.</div>'; return; }
      var porDia = {};
      ls.forEach(function(x){ (porDia[x.data] = porDia[x.data] || []).push(x); });
      el.innerHTML = Object.keys(porDia).sort().reverse().map(function(d){
        var itens = porDia[d], t = itens.reduce(function(s, x){ return s + x.minutos; }, 0);
        return '<div class="dia"><span>' + esc(diaRotulo(d)) + '</span><span>' + dur(t) + '</span></div>' +
          itens.map(function(x){
            return '<div class="item"><div class="l1"><span>Chamado #' + esc(x.chamado) + '</span><span>' + dur(x.minutos) + '</span></div>' +
              '<div class="l2">' + esc(x.descricao) + '</div>' +
              '<div class="l3"><span>' + esc(x.id) + '</span><button class="desfazer" type="button" data-id="' + esc(x.id) + '">Desfazer</button></div></div>';
          }).join('');
      }).join('');
    }).catch(function(){ $('lista').innerHTML = '<div class="vazio">Não deu para carregar seus lançamentos. Recarregue a página.</div>'; });
  }
  $('lista').addEventListener('click', function(e){
    var b = e.target.closest('.desfazer'); if (!b) return;
    if (!confirm('Desfazer o lançamento ' + b.dataset.id + '?')) return;
    api('DELETE', '/lancamentos/' + encodeURIComponent(b.dataset.id)).then(carregarPainel).catch(function(er){ alert(er.message); });
  });

  // ------------------------------------------------------------ entrada
  function ajustar(){ var t = $('texto'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; }
  $('texto').addEventListener('input', ajustar);
  $('texto').addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(this.value); } });
  $('enviar').onclick = function(){ enviar($('texto').value); };
  document.querySelectorAll('.chip').forEach(function(c){ c.onclick = function(){ enviar(c.dataset.t); }; });
  $('limpar').onclick = function(){ location.reload(); };
  carregarPainel();
  $('texto').focus();
})();
`;

function pagina({ embed }) {
    const sufixo = embedQuerySuffix(embed);
    return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diário de Horas - Yank Solutions</title><style>${STYLES}</style></head>
<body>
${embed ? '' : `<header class="topo">
  <div class="marca"><span class="ic">${ICONE}</span><span>Diário de Horas</span></div>
  <nav class="acoes"><a class="btn" href="/${sufixo}">${I.voltar}<span class="rot">Menu principal</span></a><button class="btn" id="limpar" type="button">${I.mais}<span class="rot">Nova conversa</span></button></nav>
</header>`}
<div class="faixa" role="status"><i aria-hidden="true"></i>Modo de teste: os lançamentos ficam só aqui e não vão para o GLPI. Somem quando o servidor reinicia.</div>
<div class="corpo">
  <main class="chat" aria-label="Conversa com o Diário de Horas">
    <div id="mensagens" role="log" aria-live="polite">
      <div class="boas" id="boas">
        <span class="ic" aria-hidden="true">${ICONE}</span>
        <h1>O que você fez hoje?</h1>
        <p>Escreva do seu jeito: o chamado, quanto tempo, o dia e o que foi feito. Eu monto o lançamento e você confere antes de lançar.</p>
        <div class="chips">
          <button class="chip" type="button" data-t="2h no chamado 1234 hoje, ajuste no login do portal"><span class="ci">${I.lancar}</span>2h no chamado 1234 hoje, ajuste no login<em>exemplo</em></button>
          <button class="chip" type="button" data-t="1h30 #4521 ontem reunião de alinhamento com o cliente; 45min chamado 4522 ontem, análise de log"><span class="ci">${I.duas}</span>Dois lançamentos numa mensagem<em>separe com ponto e vírgula</em></button>
          <button class="chip" type="button" data-t="quantas horas eu lancei hoje?"><span class="ci">${I.total}</span>Quantas horas lancei hoje?</button>
        </div>
      </div>
    </div>
    <div class="entrada">
      <label for="texto" class="sr">Mensagem</label>
      <textarea id="texto" rows="1" placeholder="Ex.: 2h no chamado 1234 ontem, ajuste no login"></textarea>
      <button class="enviar" id="enviar" type="button" aria-label="Enviar"><span class="txt">Enviar</span>${I.enviar}</button>
    </div>
    <div class="rodape">Nada é lançado sem o seu clique em Lançar horas.</div>
  </main>
  <aside class="painel" aria-label="Seus lançamentos">
    <h3>Suas horas</h3><p class="sub">Últimos 7 dias</p>
    <div class="total"><b id="total">0h</b><span>no total</span></div>
    <div class="semana" id="semana" aria-hidden="true"></div>
    <div id="lista"></div>
  </aside>
</div>
<script>${SCRIPT}</script>
${getGlobalScripts()}
</body></html>`;
}

module.exports = { pagina, ICONE, MARCA };
