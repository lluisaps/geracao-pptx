/**
 * Telas de carregamento do Gerador de ATE.
 *
 *  - VINHETA: abertura da página, curta, com a marca.
 *  - CARREGADOR: dentro do balão do agente enquanto ele trabalha — slides
 *    sendo montados, etapa atual (genérica), trilha de 4 etapas, cronômetro
 *    e dicas sobre o ATE. No fim vira um selo "Pronto em 0:42".
 *  - ESQUELETO: no painel da direita, miniaturas-fantasma enquanto a
 *    apresentação é gerada.
 *
 * Tudo respeita prefers-reduced-motion. O JS do cliente não usa regex nem
 * barra invertida: vai dentro de template string sem precisar de escape.
 */

const CSS = `
/* ---------------------------------------------------------- vinheta */
.vinheta{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(1200px 600px at 50% 40%,#12303f 0%,#0b1720 55%,#060d12 100%);
  transition:opacity .45s ease,visibility .45s ease}
.vinheta.sai{opacity:0;visibility:hidden}
.vinheta .marca{text-align:center;color:#fff}
.vinheta .deck{margin:0 auto 22px}
.vinheta h1{font-size:26px;font-weight:600;letter-spacing:.2px;margin:0}
.vinheta h1 span{color:#0BBBEF}
.vinheta p{margin:6px 0 18px;color:#9fb7c4;font-size:13px}
.vinheta .trilho{width:180px;height:3px;border-radius:3px;background:rgba(255,255,255,.12);margin:0 auto;overflow:hidden}
.vinheta .trilho i{display:block;height:100%;width:40%;border-radius:3px;
  background:linear-gradient(90deg,transparent,#0BBBEF,#7fe0ff,transparent);animation:yvai 1.1s ease-in-out infinite}

/* ------------------------------------- deck animado (logo de carregamento) */
.deck{position:relative;width:64px;height:48px;flex:none}
.deck .s{position:absolute;left:8px;top:6px;width:48px;height:34px;border-radius:6px;
  background:#0f2533;border:1.5px solid #1d4458;box-shadow:0 4px 10px rgba(0,0,0,.25);
  animation:ydeck 2.4s cubic-bezier(.6,.05,.3,1) infinite}
.deck .s:nth-child(1){animation-delay:0s}
.deck .s:nth-child(2){animation-delay:.8s}
.deck .s:nth-child(3){animation-delay:1.6s}
.deck .s b{position:absolute;bottom:6px;width:6px;border-radius:2px;background:#0BBBEF;transform-origin:bottom;
  animation:ybarra 2.4s ease-in-out infinite}
.deck .s b:nth-child(1){left:9px;height:9px}
.deck .s b:nth-child(2){left:18px;height:15px;animation-delay:.15s;background:#38c8f3}
.deck .s b:nth-child(3){left:27px;height:11px;animation-delay:.3s;background:#7fe0ff}
.deck .s i{position:absolute;left:8px;right:8px;top:6px;height:3px;border-radius:2px;background:#2a5a72}
@keyframes ydeck{
  0%{transform:translate(18px,4px) rotate(8deg) scale(.86);opacity:0}
  14%{transform:translate(0,0) rotate(0) scale(1);opacity:1}
  62%{transform:translate(0,0) rotate(0) scale(1);opacity:1}
  80%{transform:translate(-16px,6px) rotate(-9deg) scale(.88);opacity:.35}
  100%{transform:translate(-22px,10px) rotate(-12deg) scale(.8);opacity:0}}
@keyframes ybarra{0%,100%{transform:scaleY(.35)}40%{transform:scaleY(1)}}
@keyframes yvai{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}
@keyframes ybrilho{0%{background-position:-240px 0}100%{background-position:240px 0}}
@keyframes ypulso{0%,100%{box-shadow:0 0 0 0 rgba(11,187,239,.45)}50%{box-shadow:0 0 0 5px rgba(11,187,239,0)}}
@keyframes yentra{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

/* ----------------------------------------------- carregador no balão */
.carregador{display:flex;gap:14px;align-items:flex-start;padding:4px 2px 2px;animation:yentra .3s ease}
.carregador .info{flex:1;min-width:0}
.carregador .etapa{font-weight:600;font-size:14.5px;color:#1d2a33;min-height:21px;animation:yentra .35s ease}
.carregador .sub{font-size:12.5px;color:#5d6d78;margin-top:2px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.carregador .tempo{font-variant-numeric:tabular-nums;background:#eef6fa;color:#0a7ea4;border-radius:999px;padding:1px 8px;font-weight:600}
.carregador .barra{height:3px;border-radius:3px;background:#e6eef2;margin:10px 0 10px;overflow:hidden}
.carregador .barra i{display:block;height:100%;width:35%;border-radius:3px;
  background:linear-gradient(90deg,transparent,#0BBBEF,#7fe0ff,transparent);animation:yvai 1.3s ease-in-out infinite}
.trilha{display:flex;gap:0;align-items:center;margin:2px 0 8px;flex-wrap:wrap;row-gap:6px}
.trilha .p{display:flex;align-items:center;gap:6px;font-size:12px;color:#8a9aa5;white-space:nowrap}
.trilha .p .o{width:16px;height:16px;border-radius:50%;border:1.5px solid #c9d6de;display:flex;align-items:center;
  justify-content:center;font-size:10px;font-weight:700;color:#fff;background:#fff;flex:none;transition:all .25s ease}
.trilha .p.feita{color:#3b4b55}
.trilha .p.feita .o{background:#0BBBEF;border-color:#0BBBEF}
.trilha .p.atual{color:#0a7ea4;font-weight:600}
.trilha .p.atual .o{border-color:#0BBBEF;background:#e6f7fd;animation:ypulso 1.6s ease-in-out infinite}
.trilha .p.atual .o:after{content:'';width:6px;height:6px;border-radius:50%;background:#0BBBEF}
.trilha .l{width:18px;height:1.5px;background:#d6e1e7;margin:0 6px;flex:none}
.trilha .l.feita{background:#0BBBEF}
.dica{font-size:12.5px;color:#5d6d78;background:#f6f9fb;border:1px dashed #d9e2e8;border-radius:8px;padding:6px 10px;
  min-height:30px;transition:opacity .35s ease}
.dica b{color:#0a7ea4;font-weight:600}
.dica.troca{opacity:0}

/* selo depois que terminou */
.pronto{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:#047857;background:#e7f8f1;border-radius:999px;
  padding:2px 10px;margin-bottom:8px;cursor:default;animation:yentra .3s ease}
.pronto.erro{color:#b42318;background:#fdecea}
details.etapas{margin:-4px 0 8px}
details.etapas summary{font-size:11.5px;color:#8a9aa5;cursor:pointer;list-style:none}
details.etapas summary::-webkit-details-marker{display:none}
details.etapas ol{margin:4px 0 0;padding-left:18px;font-size:12px;color:#5d6d78}

/* ------------------------------------------- esqueleto no painel */
.esqueleto{display:none;animation:yentra .3s ease}
.esqueleto.on{display:block}
.esqueleto .topo{display:flex;align-items:center;gap:10px;margin:8px 0 12px;font-size:13px;color:#0a7ea4;font-weight:600}
.esqueleto .topo .mini{transform:scale(.62);transform-origin:left center;width:40px;height:30px}
#esq-slides{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.esqueleto .f{position:relative;aspect-ratio:16/9;border-radius:7px;overflow:hidden;
  background:linear-gradient(90deg,#eef3f6 0px,#f8fbfc 110px,#eef3f6 220px);background-size:440px 100%;
  animation:ybrilho 1.5s linear infinite;border:1px solid #e1e9ee;transition:background .35s ease,border-color .35s ease,box-shadow .35s ease}
.esqueleto .f:before{content:'';position:absolute;left:14%;right:14%;top:17%;height:8%;border-radius:3px;background:#dfe8ed;transition:background .35s}
.esqueleto .f:after{content:'';position:absolute;left:14%;width:28%;bottom:17%;height:34%;border-radius:3px;background:#dfe8ed;transition:background .35s}
.esqueleto .f.ativa,.esqueleto .f.feita{background:linear-gradient(160deg,#12303f,#0b1720);animation:none;border-color:#16384a}
.esqueleto .f.ativa{border-color:#0BBBEF;box-shadow:0 0 0 3px rgba(11,187,239,.18)}
.esqueleto .f.ativa:before,.esqueleto .f.feita:before{background:rgba(255,255,255,.14)}
.esqueleto .f.ativa:after,.esqueleto .f.feita:after{background:linear-gradient(0deg,#0BBBEF,rgba(11,187,239,.25))}
.esqueleto .f.ativa:after{animation:ybarra 1.1s ease-in-out infinite;transform-origin:bottom}
.esqueleto .f span{position:absolute;right:6px;bottom:4px;font-size:10px;color:#9fb0ba}
.esqueleto .f.ativa span,.esqueleto .f.feita span{color:#7fa3b5}
.esqueleto .f.feita span:before{content:'\\2713  ';color:#0BBBEF}

@media (prefers-reduced-motion: reduce){
  .deck .s,.deck .s b,.vinheta .trilho i,.carregador .barra i,.esqueleto .f,.esqueleto .f.ativa:after,.trilha .p.atual .o{animation:none!important}
  .deck .s:nth-child(1){opacity:1;transform:none}
  .deck .s:nth-child(2),.deck .s:nth-child(3){opacity:0}
  .carregador .barra i{width:100%;opacity:.5}
  .vinheta,.dica{transition:none}
}
`;

// marcação do deck animado (reaproveitada na vinheta, no balão e no painel)
const DECK = '<div class="deck" aria-hidden="true">' +
    '<div class="s"><i></i><b></b><b></b><b></b></div>' +
    '<div class="s"><i></i><b></b><b></b><b></b></div>' +
    '<div class="s"><i></i><b></b><b></b><b></b></div></div>';

const VINHETA = `<div class="vinheta" id="vinheta" role="status" aria-label="Carregando o Gerador de ATE">
  <div class="marca">${DECK}<h1>Gerador de <span>ATE</span></h1>
  <p>Preparando o assistente…</p><div class="trilho"><i></i></div></div></div>`;

const ESQUELETO = `<div class="esqueleto" id="esqueleto" aria-live="polite">
  <div class="topo"><div class="mini">${DECK}</div><span id="esq-txt">Montando a apresentação…</span></div>
  <div id="esq-slides"></div></div>`;

/*
 * JS do cliente. Expõe window.YCarregador com:
 *   criar(balao)  -> { etapa(rotulo), texto(), concluir(), falhar() }
 *   esqueleto(on) -> liga/desliga as miniaturas-fantasma do painel
 *   vinheta()     -> some com a abertura quando a página está pronta
 */
const JS = `
(function(){
  var DECK = ${JSON.stringify(DECK)};

  // etapas da trilha; cada rótulo genérico do servidor cai numa delas
  var ETAPAS = ['Entendendo o pedido', 'Buscando os dados', 'Montando os slides', 'Conferindo'];
  function etapaDe(rotulo){
    var r = rotulo.toLowerCase();
    if (r.indexOf('buscando os dados') >= 0) return 1;
    if (r.indexOf('gerando a apresenta') >= 0 || r.indexOf('ajustando') >= 0 || r.indexOf('revisando') >= 0) return 2;
    if (r.indexOf('conferindo') >= 0) return 3;
    return 0;
  }
  function semEmoji(t){
    // tira o ícone do começo do rótulo ("🗄️ Buscando…" -> "Buscando…")
    var i = 0;
    while (i < t.length && t.charCodeAt(i) > 255) i++;
    while (i < t.length && (t.charAt(i) === ' ' || t.charCodeAt(i) === 0xFE0F)) i++;
    return t.slice(i);
  }

  var DICAS = [
    '<b>Assertividade:</b> exceção de negócio conta como acerto — só falha do robô derruba o número.',
    '<b>Disponibilidade</b> é estimada pelos chamados de sustentação do robô no GLPI, mês a mês.',
    '<b>Slides 6 a 8</b> saem das evidências do trimestre: chamados, mudanças no robô e pendências.',
    'Perguntas como <b>"quais slides o ATE tem?"</b> respondem na hora, sem gastar tokens.',
    '<b>Horas poupadas</b> = itens entregues × tempo manual do cliente. Sem o tempo, o cartão fica "a confirmar".',
    'Banco e GLPI são consultados <b>só em leitura</b> — nada é alterado.',
    'O <b>escopo</b> vem do Oráculo, o catálogo de robôs — nunca é escrito de cabeça.',
    'Oportunidades do segmento aparecem <b>sem nome de outros clientes</b>.'
  ];

  function mmss(ms){
    var s = Math.floor(ms / 1000), m = Math.floor(s / 60); s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function criar(balao){
    var inicio = Date.now(), atual = 0, passos = [], timer = null, dicaT = null, mostrado = false, acabou = false;
    var el = document.createElement('div');
    el.className = 'carregador';
    el.setAttribute('role', 'status');
    el.innerHTML = DECK +
      '<div class="info">' +
        '<div class="etapa" aria-live="polite">Entendendo o pedido…</div>' +
        '<div class="sub"><span class="tempo">0:00</span><span class="aviso">costuma levar de 20 s a 2 min</span></div>' +
        '<div class="barra"><i></i></div>' +
        '<div class="trilha"></div>' +
        '<div class="dica"></div>' +
      '</div>';
    var eEtapa = el.querySelector('.etapa'), eTempo = el.querySelector('.tempo'),
        eAviso = el.querySelector('.aviso'), eTrilha = el.querySelector('.trilha'), eDica = el.querySelector('.dica');

    function desenharTrilha(){
      var h = '';
      ETAPAS.forEach(function(nome, i){
        var cls = i < atual ? 'feita' : (i === atual ? 'atual' : '');
        if (i) h += '<span class="l ' + (i <= atual ? 'feita' : '') + '"></span>';
        h += '<span class="p ' + cls + '"><span class="o">' + (i < atual ? '&#10003;' : '') + '</span>' + nome + '</span>';
      });
      eTrilha.innerHTML = h;
    }
    var nDica = Math.floor(Math.random() * DICAS.length);
    function trocarDica(){
      eDica.classList.add('troca');
      setTimeout(function(){
        eDica.innerHTML = '&#128161; ' + DICAS[nDica % DICAS.length]; nDica++;
        eDica.classList.remove('troca');
      }, 350);
    }
    function tique(){
      var ms = Date.now() - inicio;
      eTempo.textContent = mmss(ms);
      if (ms > 180000) eAviso.textContent = 'está demorando mais que o normal — ainda trabalhando';
      else if (ms > 60000) eAviso.textContent = 'consultas ao banco e ao GLPI podem levar um pouco mais';
    }
    desenharTrilha();
    eDica.innerHTML = '&#128161; ' + DICAS[nDica % DICAS.length]; nDica++;

    // só aparece se demorar: resposta instantânea não pisca carregador
    var atraso = setTimeout(function(){
      mostrado = true;
      balao.insertBefore(el, balao.firstChild);
      timer = setInterval(tique, 500);
      dicaT = setInterval(trocarDica, 7000);
    }, 350);

    function parar(){
      acabou = true;
      clearTimeout(atraso); clearInterval(timer); clearInterval(dicaT);
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    function selo(texto, erro){
      if (!mostrado) return null;
      var wrap = document.createElement('div');
      var s = document.createElement('span');
      s.className = 'pronto' + (erro ? ' erro' : '');
      s.textContent = texto;
      wrap.appendChild(s);
      if (passos.length) {
        var d = document.createElement('details'); d.className = 'etapas';
        var sm = document.createElement('summary'); sm.textContent = 'ver as ' + passos.length + ' etapas';
        var ol = document.createElement('ol');
        passos.forEach(function(p){ var li = document.createElement('li'); li.textContent = p; ol.appendChild(li); });
        d.appendChild(sm); d.appendChild(ol); wrap.appendChild(d);
      }
      return wrap;
    }

    return {
      etapa: function(rotulo){
        var limpo = semEmoji(rotulo);
        if (passos[passos.length - 1] !== limpo) passos.push(limpo);
        var n = etapaDe(rotulo);
        if (n > atual) { atual = n; desenharTrilha(); }
        eEtapa.style.animation = 'none'; void eEtapa.offsetWidth; eEtapa.style.animation = '';
        eEtapa.textContent = limpo;
      },
      // o elemento precisa continuar no topo do balão quando o texto redesenha
      reancorar: function(){ if (mostrado && !acabou && el.parentNode !== balao) balao.insertBefore(el, balao.firstChild); },
      concluir: function(){
        var dur = mmss(Date.now() - inicio);
        parar();
        return selo('\\u2713 Pronto em ' + dur, false);
      },
      falhar: function(){
        parar();
        return selo('Interrompido', true);
      }
    };
  }

  // ---------------------------------------------------- esqueleto do painel
  var esqT = null;
  function esqueleto(on){
    var box = document.getElementById('esqueleto');
    if (!box) return;
    clearInterval(esqT);
    var vazio = document.getElementById('painel-vazio');
    var slides = document.getElementById('slides');
    if (!on) {
      box.classList.remove('on');
      // sem slides ainda (falhou ou parou): volta a mensagem do painel vazio
      if (vazio && slides && !slides.children.length) vazio.style.display = '';
      return;
    }
    if (vazio) vazio.style.display = 'none';
    var lista = document.getElementById('esq-slides');
    lista.innerHTML = '';
    var n = 8, i = 0;
    for (var k = 0; k < n; k++) {
      var f = document.createElement('div'); f.className = 'f';
      var sp = document.createElement('span'); sp.textContent = 'slide ' + (k + 1); f.appendChild(sp);
      lista.appendChild(f);
    }
    var fs = lista.children, txt = document.getElementById('esq-txt');
    function passo(){
      for (var j = 0; j < fs.length; j++) fs[j].className = 'f' + (j < i ? ' feita' : (j === i ? ' ativa' : ''));
      txt.textContent = i < n ? 'Montando o slide ' + (i + 1) + ' de ' + n + '…' : 'Gerando a conferência visual…';
      i = i < n ? i + 1 : i;
    }
    passo();
    esqT = setInterval(passo, 1100);
    box.classList.add('on');
  }

  // ---------------------------------------------------------------- vinheta
  function vinheta(){
    var v = document.getElementById('vinheta');
    if (!v) return;
    var t0 = window.__yInicio || Date.now();
    var sair = function(){
      var espera = Math.max(0, 650 - (Date.now() - t0));
      setTimeout(function(){
        v.classList.add('sai');
        setTimeout(function(){ if (v.parentNode) v.parentNode.removeChild(v); }, 500);
      }, espera);
    };
    if (document.readyState === 'complete') sair();
    else window.addEventListener('load', sair);
  }

  window.YCarregador = { criar: criar, esqueleto: esqueleto, vinheta: vinheta };
})();
`;

module.exports = { CSS, VINHETA, ESQUELETO, JS, DECK };
