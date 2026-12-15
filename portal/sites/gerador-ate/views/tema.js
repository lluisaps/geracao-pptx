/**
 * Tema visual do Gerador de ATE — "suíte de bancada" (dez/2026).
 *
 *   STYLES  base da página (barra de topo, chat, painel, botões)
 *   TEMA    recolore as telas de carregamento (carregamento.js) — vem DEPOIS
 *           do CSS delas, para valer por cima
 *   ICONE   glifo branco do bot (deck de slides com uma barra subindo),
 *           usado dentro do ladrilho em gradiente (MARCA)
 *   MARCA   ladrilho completo (gradiente + glifo), para quem precisa da logo
 *           pronta — as guias do topo usam esta
 *
 * O único elemento forte é a barra de topo em tinta índigo, que o Gerador e o
 * Diário de Horas dividem; o resto é papel frio, branco e linha fina. Cada bot
 * tem a sua cor: o ATE é violeta (--cor), o Diário é azul.
 */

// deck de slides: dois slides atrás, o da frente com barras subindo
const ICONE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none">' +
    '<rect x="7.5" y="3" width="13" height="10" rx="2.2" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>' +
    '<rect x="5.5" y="5.5" width="13" height="10" rx="2.2" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>' +
    '<rect x="3" y="8.5" width="14" height="11.5" rx="2.4" fill="#fff"/>' +
    '<rect x="6" y="15" width="2" height="2.6" rx=".6" fill="#5B3FF0"/>' +
    '<rect x="9.2" y="13" width="2" height="4.6" rx=".6" fill="#5B3FF0"/>' +
    '<rect x="12.4" y="11" width="2" height="6.6" rx=".6" fill="#2E7CF6"/></svg>';

const MARCA = '<span style="display:inline-grid;place-items:center;width:22px;height:22px;border-radius:7px;' +
    'background:linear-gradient(140deg,#8B6CFF,#5B3FF0 55%,#3B5BF5)">' + ICONE.replace('width="18" height="18"', 'width="15" height="15"') + '</span>';

const STYLES = `
:root{
  --tinta:#17123A;--tinta-2:#231B57;--tinta-3:#2F2670;
  --cor:#5B3FF0;--cor-forte:#4A2FD6;--cor-suave:#EEEAFF;--cor-linha:#CFC6FF;
  --azul:#2E7CF6;--azul-suave:#EAF2FF;
  --grad:linear-gradient(140deg,#8B6CFF 0%,#5B3FF0 55%,#3B5BF5 100%);
  --papel:#F4F5F9;--branco:#FFFFFF;
  --linha:#E3E3EC;--linha-forte:#CDCCDB;
  --texto:#17142E;--suave:#4F4C66;--fraco:#6E6B85;
  --ok:#0A7A55;--ok-suave:#E8F6F0;--alerta:#A35A00;--alerta-suave:#FFF5E5;--erro:#C42B2B;--erro-suave:#FDEEEE;
  --sombra:0 1px 2px rgba(23,18,58,.05);
  --sombra-alta:0 12px 32px rgba(23,18,58,.12);
  --raio:14px;--raio-p:10px;
  --fonte:'Segoe UI Variable Text','Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif;
  --fonte-titulo:'Segoe UI Variable Display','Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif;
}
*{box-sizing:border-box}
html,body{height:100%}
body{height:100vh;height:100dvh;margin:0;font-family:var(--fonte);color:var(--texto);background:var(--papel);
  display:flex;flex-direction:column;-webkit-font-smoothing:antialiased;font-feature-settings:"tnum" 0}
::selection{background:rgba(91,63,240,.18)}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:#D6D5E2;border-radius:10px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:#B9B7CC;background-clip:padding-box}

/* ------------------------------------------------------------ barra de topo (tinta) */
.header-nav{display:flex;align-items:center;gap:16px;padding:0 18px;height:58px;flex:none;background:var(--tinta);color:#fff;
  border-bottom:1px solid #0E0A26;position:relative;z-index:5}
.marca-topo{display:flex;align-items:center;gap:11px;font-family:var(--fonte-titulo);font-weight:600;font-size:15.5px;letter-spacing:-.01em;color:#fff;white-space:nowrap}
.marca-topo i{width:32px;height:32px;border-radius:9px;background:var(--grad);display:inline-flex;align-items:center;justify-content:center;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 2px 8px rgba(91,63,240,.45)}
.nav-acoes{display:flex;gap:6px;align-items:center;margin-left:auto}
.home-button.ver-slides,.fechar-painel{display:none}
.contagem{display:inline-block;min-width:20px;padding:0 6px;margin-left:5px;border-radius:6px;background:#fff;color:var(--tinta);font-size:11.5px;font-weight:700;line-height:19px;text-align:center}
.contagem:empty{display:none}
.veu{display:none}
.home-button{color:#CFCBEA;text-decoration:none;font-size:13.5px;padding:7px 12px;border-radius:var(--raio-p);background:transparent;
  border:1px solid transparent;cursor:pointer;font-family:inherit;transition:background .15s ease,color .15s ease;display:inline-flex;align-items:center;gap:6px}
.home-button:hover{color:#fff;background:rgba(255,255,255,.08)}
#nova{border-color:rgba(255,255,255,.18);color:#fff}
#nova:hover{background:rgba(255,255,255,.12)}
body.embed .header-nav{display:none}

/* ------------------------------------------------------------ layout */
.app{flex:1;display:grid;grid-template-columns:minmax(0,1fr);min-height:0}
/* o painel da apresentação só existe depois que o agente começa a gerar */
.painel{display:none}
body.com-painel .app{grid-template-columns:minmax(0,1fr) clamp(300px,30vw,440px)}
body.com-painel .painel{display:block;animation:yentra .3s ease}
.chat{display:flex;flex-direction:column;min-height:0}
.mensagens{flex:1;overflow-y:auto;padding:32px 28px 12px;scroll-behavior:smooth}
.msg{max-width:780px;margin:0 auto 22px;display:flex;gap:12px}
.msg .av{flex:none;width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;margin-top:2px}
.msg.agente .av{background:var(--grad);color:#fff}
.msg.agente .av svg{width:16px;height:16px}
.msg.voce{flex-direction:row-reverse}
.msg.voce .av{background:var(--branco);border:1px solid var(--linha);color:var(--suave)}

/* ------------------------------------------------------------ balões */
.balao{background:var(--branco);border:1px solid var(--linha);border-radius:4px var(--raio) var(--raio) var(--raio);padding:13px 17px;
  font-size:14.5px;line-height:1.62;min-width:0;overflow-wrap:anywhere;box-shadow:var(--sombra)}
.msg.voce .balao{background:var(--tinta-2);border:0;color:#F3F1FF;border-radius:var(--raio) 4px var(--raio) var(--raio);white-space:pre-wrap;box-shadow:none}
.balao p{margin:0 0 8px}.balao p:last-child{margin-bottom:0}
.balao strong{color:#0F0C26;font-weight:650}
.msg.voce .balao strong{color:#fff}
.balao ul,.balao ol{margin:4px 0 8px;padding-left:20px}
.balao li{margin:2px 0}
.balao li::marker{color:var(--cor)}
.balao code{background:var(--cor-suave);color:var(--cor-forte);padding:1px 6px;border-radius:6px;font-size:13px}
.balao table{border-collapse:separate;border-spacing:0;margin:10px 0;font-size:13px;border:1px solid var(--linha);border-radius:var(--raio-p);overflow:hidden;font-variant-numeric:tabular-nums}
.balao td,.balao th{padding:7px 11px;text-align:left;vertical-align:top;border-bottom:1px solid var(--linha)}
.balao tr:last-child td{border-bottom:0}
.balao th{background:#F7F7FB;color:var(--suave);font-weight:600}
.balao td.num{text-align:right;white-space:nowrap}
.balao h3,.balao h4{margin:14px 0 4px;font-family:var(--fonte-titulo);font-size:15px;font-weight:650;color:var(--texto)}
.balao pre.formula{background:#F7F7FB;border:1px solid var(--linha);border-radius:var(--raio-p);padding:10px 12px;font-size:12.5px;
  overflow-x:auto;margin:6px 0 8px;color:var(--tinta-3)}
.digitando{color:var(--fraco);font-size:13px}

/* ------------------------------------------------------------ abertura */
.boasvindas{max-width:780px;margin:7vh auto 0;color:var(--suave)}
.boasvindas .selo{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:14px;background:var(--grad);
  margin-bottom:22px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 8px 20px rgba(91,63,240,.28);font-size:0}
.boasvindas .selo svg{width:26px;height:26px}
.boasvindas h1{font-family:var(--fonte-titulo);color:var(--texto);font-size:40px;line-height:1.08;margin:0 0 12px;font-weight:650;letter-spacing:-.025em}
.boasvindas p{font-size:15.5px;line-height:1.6;margin:0;max-width:56ch}
.sugestoes{display:flex;flex-direction:column;margin:30px 0 0;border-top:1px solid var(--linha)}
.sugestoes button{display:flex;align-items:center;gap:12px;background:transparent;border:0;border-bottom:1px solid var(--linha);padding:14px 4px;font-size:14.5px;
  color:var(--texto);cursor:pointer;font-family:inherit;text-align:left;transition:background .15s ease,padding .15s ease}
.sugestoes button:hover{background:var(--branco);padding-left:12px}
.sugestoes button .ic{flex:none;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--cor-suave);color:var(--cor)}
.sugestoes button .ic.ja{background:#FFF4D6;color:#9A6200}
.sugestoes button .dica-s{margin-left:auto;font-size:12.5px;color:var(--fraco)}
.sugestoes button:first-child{font-weight:600}

/* ------------------------------------------------------------ entrada */
.entrada{flex:none;padding:10px 28px 18px}
.caixa{max-width:780px;margin:0 auto;display:flex;gap:10px;align-items:flex-end;background:var(--branco);border:1px solid var(--linha-forte);
  border-radius:var(--raio);padding:8px 8px 8px 16px;transition:border-color .15s ease,box-shadow .15s ease}
.caixa:focus-within{border-color:var(--cor);box-shadow:0 0 0 4px rgba(91,63,240,.12)}
.caixa textarea{flex:1;border:0;resize:none;font:inherit;font-size:15px;padding:9px 2px;max-height:180px;outline:none;color:var(--texto);background:transparent}
.caixa textarea::placeholder{color:#8A879E}
.caixa button{background:var(--tinta);color:#fff;border:0;border-radius:var(--raio-p);height:40px;padding:0 16px;font-weight:600;cursor:pointer;
  font-family:inherit;font-size:14px;display:inline-flex;align-items:center;gap:8px;transition:background .15s ease}
.caixa button:hover{background:var(--cor)}
.caixa button[disabled]{background:#ECEBF2;color:var(--fraco);cursor:not-allowed}
.nota{max-width:780px;margin:8px auto 0;font-size:12px;color:var(--fraco);text-align:center}

/* ------------------------------------------------------------ painel */
.painel{overflow-y:auto;padding:22px;background:var(--branco);border-left:1px solid var(--linha)}
.painel h2{font-family:var(--fonte-titulo);font-size:16px;margin:0 0 4px;color:var(--texto);font-weight:650;letter-spacing:-.01em}
.painel .vazio{color:var(--fraco);font-size:13.5px;line-height:1.55}
.baixar{display:flex;align-items:center;justify-content:center;gap:8px;margin:14px 0 18px;background:var(--tinta);color:#fff;text-decoration:none;
  padding:12px 14px;border-radius:var(--raio-p);font-weight:600;font-size:14px;transition:background .15s ease}
.baixar:hover{background:var(--cor)}
.slides figure{margin:0 0 14px}
.slide-btn{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;border-radius:8px}
.slides img{width:100%;border-radius:8px;border:1px solid var(--linha);display:block;cursor:zoom-in;transition:box-shadow .2s ease}
.slides img:hover{box-shadow:var(--sombra-alta)}
.slides figcaption{font-size:12px;color:var(--fraco);margin-top:6px;font-variant-numeric:tabular-nums}
.ficha{border:1px solid var(--linha);background:#F9F9FC;border-radius:var(--raio-p);padding:13px 15px;margin:0 0 24px;font-size:13.5px}
.ficha h3{font-size:13.5px;margin:0 0 10px;color:var(--texto);font-weight:650}
.ficha h3 span{color:var(--fraco)}
.ficha dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0}
.ficha dt{color:var(--fraco)}.ficha dd{margin:0;font-weight:600}
.ficha dd.falta{color:var(--alerta);font-weight:500}

/* ------------------------------------------------------------ controles */
.opcoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.opcoes button{background:var(--branco);border:1px solid var(--cor-linha);color:var(--cor-forte);border-radius:var(--raio-p);padding:8px 14px;
  font-size:13.5px;cursor:pointer;font-family:inherit;font-weight:600;transition:background .15s ease,color .15s ease,border-color .15s ease}
.opcoes button:hover{background:var(--cor);border-color:var(--cor);color:#fff}
.opcoes button[disabled]{opacity:.5;cursor:default;background:#F4F4F8;color:var(--fraco);border-color:var(--linha)}
.opcoes input{width:120px;padding:8px 12px;border:1px solid var(--linha-forte);border-radius:var(--raio-p);font:inherit;font-size:14px;
  background:var(--branco);color:var(--texto);outline:none}
.opcoes input:focus{border-color:var(--cor);box-shadow:0 0 0 3px rgba(91,63,240,.12)}
.opcoes label{font-size:13px;color:var(--suave);align-self:center}
.rapida{display:inline-flex;align-items:center;gap:5px;margin-top:10px;font-size:12px;color:#8A5600;background:#FFF6E0;border-radius:6px;padding:2px 8px}
.zoom{position:fixed;inset:0;background:rgba(15,11,38,.78);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;z-index:50;padding:24px}
.zoom img{max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.zoom-fechar{position:absolute;top:14px;right:14px;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;border:0;background:rgba(255,255,255,.94);color:var(--texto);font-size:18px;cursor:pointer}

/* ------------------------------------------------------------ acessibilidade */
:focus-visible{outline:2px solid var(--cor);outline-offset:2px;border-radius:8px}
.header-nav :focus-visible{outline-color:#fff}
.caixa textarea:focus-visible{outline:0}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;
  transition-duration:.01ms!important;scroll-behavior:auto!important}}
@media (pointer:coarse){.home-button,.opcoes button,.opcoes input,.sugestoes button{min-height:44px}.caixa button{height:44px}}

/* ------------------------------------------------------------ telas grandes */
@media (min-width:1600px){.msg,.caixa,.nota,.boasvindas{max-width:880px}.balao{font-size:15px}}

/* ------------------------------------------------------------ tablet e celular: slides numa gaveta */
@media (max-width:900px){
  .app{grid-template-columns:1fr}
  body.com-painel .home-button.ver-slides{display:inline-flex;align-items:center}
  body.com-painel .app{grid-template-columns:1fr}
  .painel{position:fixed;top:0;right:0;bottom:0;width:min(440px,100%);z-index:45;
    box-shadow:-20px 0 50px rgba(23,18,58,.2);transform:translateX(102%);
    transition:transform .25s ease;visibility:hidden;padding-top:58px}
  .painel.aberto{transform:none;visibility:visible}
  .fechar-painel{display:inline-flex;position:absolute;top:12px;right:14px;align-items:center;justify-content:center;width:38px;height:38px;
    border-radius:var(--raio-p);border:1px solid var(--linha);background:var(--branco);color:var(--suave);font-size:18px;cursor:pointer}
  .veu.aberto{display:block;position:fixed;inset:0;background:rgba(15,11,38,.4);z-index:44}
  .mensagens{padding:22px 16px 8px}.entrada{padding:8px 14px 14px}.boasvindas h1{font-size:32px}
  .boasvindas{margin-top:3vh}
  .rotulo{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
}
@media (max-width:560px){
  .header-nav{padding:0 10px;gap:8px;height:54px}
  .marca-topo span{display:none}
  .home-button{padding:7px 9px}
  .msg{gap:8px}.msg .av{width:26px;height:26px;border-radius:8px}
  .balao{padding:10px 12px;font-size:14px}
  .balao table{display:block;overflow-x:auto;max-width:100%}
  .caixa{padding:6px 6px 6px 12px}
  .caixa textarea{font-size:16px}           /* evita o zoom automático do iPhone */
  .caixa button{padding:0 13px}.caixa button .txt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
  .boasvindas h1{font-size:27px}.boasvindas p{font-size:14.5px}
  .sugestoes button .dica-s{display:none}
  .nota{font-size:11px}
}
@media (max-height:520px) and (orientation:landscape){.boasvindas{margin-top:8px}.boasvindas .selo,.boasvindas p{display:none}
  .sugestoes{margin-top:10px}}
`;

const TEMA = `
/* vinheta: papel, logo grande e o deck animado */
.vinheta{background:var(--papel)}
.vinheta .marca{color:var(--texto)}
.vinheta h1{font-family:var(--fonte-titulo);font-weight:650;letter-spacing:-.02em}
.vinheta h1 span{color:var(--cor)}
.vinheta p{color:var(--suave)}
.vinheta .trilho{background:#E3E3EC}
.vinheta .trilho i,.carregador .barra i{background:linear-gradient(90deg,transparent,var(--cor),var(--azul),transparent)}

/* deck animado (slides brancos com barras violeta/azul) */
.deck .s{background:#FFFFFF;border-color:#D8D2FF;box-shadow:0 6px 14px rgba(23,18,58,.10)}
.deck .s i{background:#E8E4FF}
.deck .s b:nth-child(1){background:#8B6CFF}
.deck .s b:nth-child(2){background:#5B3FF0}
.deck .s b:nth-child(3){background:#2E7CF6}

/* carregador no balão */
.carregador .etapa{color:var(--texto)}
.carregador .sub{color:var(--suave)}
.carregador .tempo{background:var(--cor-suave);color:var(--cor-forte);font-variant-numeric:tabular-nums}
.carregador .barra{background:#EEEEF4}
.trilha .p{color:var(--fraco)}
.trilha .p .o{border-color:#D3D2E0;background:#fff}
.trilha .p.feita{color:var(--suave)}
.trilha .p.feita .o{background:var(--cor);border-color:transparent}
.trilha .p.atual{color:var(--cor-forte)}
.trilha .p.atual .o{border-color:var(--cor);background:var(--cor-suave)}
.trilha .p.atual .o:after{background:var(--cor)}
.trilha .l{background:#E3E3EC}
.trilha .l.feita{background:var(--cor)}
@keyframes ypulso{0%,100%{box-shadow:0 0 0 0 rgba(91,63,240,.35)}50%{box-shadow:0 0 0 5px rgba(91,63,240,0)}}
.dica{color:var(--suave);background:#F9F9FC;border:1px solid var(--linha)}
.dica b{color:var(--cor-forte)}
.pronto{color:var(--ok);background:var(--ok-suave);border:1px solid #C9EADB}
.pronto.erro{color:var(--erro);background:var(--erro-suave);border-color:#F5CFCF}
details.etapas summary{color:var(--fraco)}
details.etapas ol{color:var(--suave)}

/* esqueleto no painel */
.esqueleto .topo{color:var(--cor-forte)}
.esqueleto .f{background:linear-gradient(90deg,#F1F1F6 0px,#FAFAFD 110px,#F1F1F6 220px);background-size:440px 100%;border-color:var(--linha)}
.esqueleto .f:before,.esqueleto .f:after{background:#E6E5EF}
.esqueleto .f.ativa,.esqueleto .f.feita{background:#fff;border-color:#D8D2FF}
.esqueleto .f.ativa{border-color:var(--cor);box-shadow:0 0 0 3px rgba(91,63,240,.14)}
.esqueleto .f.ativa:before,.esqueleto .f.feita:before{background:#E8E4FF}
.esqueleto .f.ativa:after,.esqueleto .f.feita:after{background:linear-gradient(0deg,var(--cor),rgba(46,124,246,.45))}
.esqueleto .f span{color:var(--fraco)}
.esqueleto .f.ativa span,.esqueleto .f.feita span{color:var(--cor-forte)}
.esqueleto .f.feita span:before{color:var(--cor)}
`;

module.exports = { STYLES, TEMA, ICONE, MARCA };
