/**
 * Tema visual do chat do Gerador de ATE: CLARO, com roxo e azul de destaque.
 *
 *   STYLES  base da página (layout, chat, painel, botões)
 *   TEMA    recolore as telas de carregamento (carregamento.js) — vem DEPOIS
 *           do CSS delas, para valer por cima
 *   ICONE   marca do assistente (gráfico de barras num quadrado em gradiente)
 *
 * Cores em variáveis no :root; o gradiente roxo -> azul é só para destaque.
 */

// robozinho: antena, cabeça arredondada, olhos e boca (branco sobre o gradiente)
const ICONE = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none">' +
    '<line x1="12" y1="3.2" x2="12" y2="6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
    '<circle cx="12" cy="2.6" r="1.4" fill="#fff"/>' +
    '<rect x="2.3" y="10.2" width="1.9" height="4.2" rx=".95" fill="#fff" opacity=".8"/>' +
    '<rect x="19.8" y="10.2" width="1.9" height="4.2" rx=".95" fill="#fff" opacity=".8"/>' +
    '<rect x="4.8" y="6.2" width="14.4" height="12.4" rx="4" fill="#fff"/>' +
    '<circle cx="9.4" cy="11.6" r="1.7" fill="#6366F1"/>' +
    '<circle cx="14.6" cy="11.6" r="1.7" fill="#6366F1"/>' +
    '<rect x="9.4" y="14.9" width="5.2" height="1.5" rx=".75" fill="#7C3AED" opacity=".55"/></svg>';

const STYLES = `
:root{
  --roxo:#7C3AED;--roxo-claro:#8B5CF6;--azul:#3B82F6;
  --grad:linear-gradient(135deg,#7C3AED 0%,#6366F1 50%,#3B82F6 100%);
  --fundo:#F7F6FD;--branco:#FFFFFF;
  --linha:#E7E4F5;--linha-forte:#C4B5FD;
  --texto:#1E1B3A;--suave:#5B5876;--fraco:#8D8AA6;
  --lilas:#F3EFFF;--lilas-2:#EDE7FE;--azulado:#EEF4FF;
  --ok:#059669;--alerta:#B45309;--erro:#DC2626;
  --sombra:0 1px 2px rgba(30,27,58,.04),0 6px 20px rgba(76,61,160,.07);
  --raio:16px;
}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;font-family:'Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif;color:var(--texto);
  background:
    radial-gradient(900px 480px at 0% -10%,rgba(139,92,246,.10),transparent 60%),
    radial-gradient(800px 480px at 100% 110%,rgba(59,130,246,.09),transparent 60%),
    var(--fundo);
  display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
::selection{background:rgba(139,92,246,.22)}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:#DCD7F0;border-radius:10px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:#C4B5FD;background-clip:padding-box}

/* ------------------------------------------------------------ topo */
.header-nav{display:flex;justify-content:space-between;align-items:center;padding:12px 22px;flex:none;
  background:rgba(255,255,255,.75);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--linha)}
.marca-topo{display:flex;align-items:center;gap:10px;font-weight:650;font-size:15px;letter-spacing:.1px;color:var(--texto)}
.marca-topo i{width:30px;height:30px;border-radius:9px;background:var(--grad);display:inline-flex;align-items:center;justify-content:center;
  box-shadow:0 4px 12px rgba(99,102,241,.30)}
.nav-acoes{display:flex;gap:8px}
.home-button{color:var(--suave);text-decoration:none;font-size:13.5px;padding:7px 14px;border-radius:999px;background:var(--branco);
  border:1px solid var(--linha);cursor:pointer;font-family:inherit;transition:all .2s ease}
.home-button:hover{color:var(--roxo);border-color:var(--linha-forte);background:var(--lilas)}
body.embed .header-nav{display:none}

/* ------------------------------------------------------------ layout */
.app{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 400px;min-height:0}
.chat{display:flex;flex-direction:column;min-height:0}
.mensagens{flex:1;overflow-y:auto;padding:28px 28px 12px;scroll-behavior:smooth}
.msg{max-width:800px;margin:0 auto 18px;display:flex;gap:12px;animation:yentra .25s ease}
.msg .av{flex:none;width:34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700}
.msg.agente .av{background:var(--grad);color:#fff;box-shadow:0 4px 12px rgba(99,102,241,.28)}
.msg.voce{flex-direction:row-reverse}
.msg.voce .av{background:var(--branco);border:1px solid var(--linha);color:var(--suave)}

/* ------------------------------------------------------------ balões */
.balao{background:var(--branco);border:1px solid var(--linha);border-radius:4px var(--raio) var(--raio) var(--raio);padding:12px 16px;
  font-size:14.5px;line-height:1.6;min-width:0;overflow-wrap:anywhere;box-shadow:var(--sombra)}
.msg.voce .balao{background:var(--grad);border:0;color:#fff;border-radius:var(--raio) 4px var(--raio) var(--raio);white-space:pre-wrap;
  box-shadow:0 8px 22px rgba(99,102,241,.25)}
.balao p{margin:0 0 8px}.balao p:last-child{margin-bottom:0}
.balao strong{color:#14112E}
.msg.voce .balao strong{color:#fff}
.balao ul,.balao ol{margin:4px 0 8px;padding-left:20px}
.balao li::marker{color:var(--roxo-claro)}
.balao code{background:var(--lilas);color:#5B21B6;padding:1px 6px;border-radius:6px;font-size:13px}
.balao table{border-collapse:separate;border-spacing:0;margin:8px 0;font-size:13px;border:1px solid var(--linha);border-radius:10px;overflow:hidden}
.balao td,.balao th{padding:6px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--linha)}
.balao tr:last-child td{border-bottom:0}
.balao th{background:var(--lilas);color:#4C1D95;font-weight:600}
.balao td.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.balao h3,.balao h4{margin:12px 0 4px;font-size:14.5px;color:#5B21B6}
.balao pre.formula{background:#FAF9FF;border:1px solid var(--linha);border-radius:10px;padding:10px 12px;font-size:12.5px;
  overflow-x:auto;margin:6px 0 8px;color:#3730A3}
.digitando{color:var(--fraco);font-size:13px}

/* ------------------------------------------------------------ boas-vindas */
.boasvindas{max-width:760px;margin:6vh auto 0;text-align:center;color:var(--suave)}
.boasvindas .selo{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--roxo);background:var(--lilas);
  border:1px solid var(--lilas-2);border-radius:999px;padding:4px 12px;margin-bottom:18px}
.boasvindas h1{color:var(--texto);font-size:34px;line-height:1.15;margin:0 0 10px;font-weight:700;letter-spacing:-.5px}
.boasvindas h1 span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.boasvindas p{font-size:14.5px;line-height:1.6;margin:0 auto;max-width:560px}
.sugestoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:26px auto 0;max-width:720px}
.sugestoes button{background:var(--branco);border:1px solid var(--linha);border-radius:14px;padding:14px;font-size:13.5px;color:var(--texto);
  cursor:pointer;font-family:inherit;text-align:left;line-height:1.4;transition:all .2s ease;box-shadow:var(--sombra)}
.sugestoes button:hover{border-color:var(--linha-forte);transform:translateY(-2px);box-shadow:0 10px 24px rgba(124,58,237,.12)}

/* ------------------------------------------------------------ entrada */
.entrada{flex:none;padding:10px 28px 20px}
.caixa{max-width:800px;margin:0 auto;display:flex;gap:10px;align-items:flex-end;background:var(--branco);border:1px solid var(--linha);
  border-radius:20px;padding:8px 8px 8px 14px;transition:border-color .2s ease,box-shadow .2s ease;box-shadow:var(--sombra)}
.caixa:focus-within{border-color:var(--linha-forte);box-shadow:0 0 0 4px rgba(139,92,246,.12),0 10px 26px rgba(59,130,246,.10)}
.caixa textarea{flex:1;border:0;resize:none;font:inherit;font-size:14.5px;padding:8px 2px;max-height:180px;outline:none;color:var(--texto);background:transparent}
.caixa textarea::placeholder{color:var(--fraco)}
.caixa button{background:var(--grad);color:#fff;border:0;border-radius:14px;height:40px;padding:0 18px;font-weight:600;cursor:pointer;
  font-family:inherit;font-size:14px;display:inline-flex;align-items:center;gap:6px;box-shadow:0 6px 16px rgba(99,102,241,.30);
  transition:transform .15s ease,filter .15s ease}
.caixa button:hover{filter:brightness(1.08);transform:translateY(-1px)}
.caixa button[disabled]{background:#ECEAF4;box-shadow:none;color:var(--fraco);cursor:not-allowed;transform:none}
.nota{max-width:800px;margin:8px auto 0;font-size:11.5px;color:var(--fraco);text-align:center}

/* ------------------------------------------------------------ painel */
.painel{overflow-y:auto;padding:22px;background:rgba(255,255,255,.6);border-left:1px solid var(--linha)}
.painel h2{font-size:12px;margin:0 0 6px;text-transform:uppercase;letter-spacing:1.2px;color:var(--fraco);font-weight:650}
.painel .vazio{color:var(--fraco);font-size:13px;line-height:1.55}
.baixar{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0 16px;background:var(--grad);color:#fff;text-decoration:none;
  padding:11px 14px;border-radius:12px;font-weight:600;font-size:14px;box-shadow:0 8px 20px rgba(99,102,241,.28)}
.baixar:hover{filter:brightness(1.08)}
.slides figure{margin:0 0 14px}
.slides img{width:100%;border-radius:10px;border:1px solid var(--linha);display:block;cursor:zoom-in;transition:transform .2s ease,box-shadow .2s ease}
.slides img:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(30,27,58,.18)}
.slides figcaption{font-size:11.5px;color:var(--fraco);margin-top:5px}
.ficha{border:1px solid var(--linha);background:var(--branco);border-radius:14px;padding:12px 14px;margin:0 0 22px;font-size:13px;box-shadow:var(--sombra)}
.ficha h3{font-size:11.5px;margin:0 0 8px;color:var(--fraco);font-weight:650;text-transform:uppercase;letter-spacing:1px}
.ficha h3 span{text-transform:none;letter-spacing:0;font-weight:400}
.ficha dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0}
.ficha dt{color:var(--fraco)}.ficha dd{margin:0;font-weight:600}
.ficha dd.falta{color:var(--alerta);font-weight:500}

/* ------------------------------------------------------------ controles */
.opcoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.opcoes button{background:var(--lilas);border:1px solid var(--lilas-2);color:var(--roxo);border-radius:999px;padding:7px 15px;
  font-size:13.5px;cursor:pointer;font-family:inherit;font-weight:600;transition:all .15s ease}
.opcoes button:hover{background:var(--grad);border-color:transparent;color:#fff}
.opcoes button[disabled]{opacity:.45;cursor:default;background:#F4F3F8;color:var(--fraco);border-color:var(--linha)}
.opcoes input{width:120px;padding:7px 12px;border:1px solid var(--linha);border-radius:10px;font:inherit;font-size:14px;
  background:var(--branco);color:var(--texto);outline:none}
.opcoes input:focus{border-color:var(--linha-forte);box-shadow:0 0 0 3px rgba(139,92,246,.12)}
.opcoes label{font-size:13px;color:var(--suave);align-self:center}
.rapida{display:inline-block;margin-top:10px;font-size:11.5px;color:#1D4ED8;background:var(--azulado);border:1px solid #DBE7FE;
  border-radius:999px;padding:2px 10px}
.zoom{position:fixed;inset:0;background:rgba(20,17,46,.72);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;z-index:50;padding:24px}
.zoom img{max-width:100%;max-height:100%;border-radius:12px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
@media (max-width:900px){.app{grid-template-columns:1fr}.painel{border-left:0;border-top:1px solid var(--linha)}
  .mensagens{padding:18px 14px 8px}.entrada{padding:8px 14px 14px}.boasvindas h1{font-size:26px}}
`;

const TEMA = `
/* vinheta clara */
.vinheta{background:radial-gradient(900px 500px at 25% 15%,rgba(139,92,246,.16),transparent 60%),
  radial-gradient(800px 500px at 85% 90%,rgba(59,130,246,.14),transparent 60%),#F7F6FD}
.vinheta .marca{color:var(--texto)}
.vinheta h1 span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.vinheta p{color:var(--suave)}
.vinheta .trilho{background:#E7E4F5}
.vinheta .trilho i,.carregador .barra i{background:linear-gradient(90deg,transparent,#8B5CF6,#60A5FA,transparent)}

/* deck animado (slides claros com barras roxo/azul) */
.deck .s{background:#FFFFFF;border-color:#D9D2FB;box-shadow:0 6px 14px rgba(76,61,160,.14)}
.deck .s i{background:#E4DEFD}
.deck .s b:nth-child(1){background:#8B5CF6}
.deck .s b:nth-child(2){background:#6366F1}
.deck .s b:nth-child(3){background:#60A5FA}

/* carregador no balão */
.carregador .etapa{color:var(--texto)}
.carregador .sub{color:var(--suave)}
.carregador .tempo{background:var(--lilas);color:var(--roxo)}
.carregador .barra{background:#EFEDF8}
.trilha .p{color:var(--fraco)}
.trilha .p .o{border-color:#D6D2E8;background:#fff}
.trilha .p.feita{color:var(--suave)}
.trilha .p.feita .o{background:var(--grad);border-color:transparent}
.trilha .p.atual{color:var(--roxo)}
.trilha .p.atual .o{border-color:#8B5CF6;background:var(--lilas)}
.trilha .p.atual .o:after{background:#8B5CF6}
.trilha .l{background:#E2DFEE}
.trilha .l.feita{background:linear-gradient(90deg,#8B5CF6,#60A5FA)}
@keyframes ypulso{0%,100%{box-shadow:0 0 0 0 rgba(139,92,246,.35)}50%{box-shadow:0 0 0 5px rgba(139,92,246,0)}}
.dica{color:var(--suave);background:#FAF9FF;border:1px dashed #DCD6F4}
.dica b{color:var(--roxo)}
.pronto{color:var(--ok);background:#ECFDF5;border:1px solid #CDEFE0}
.pronto.erro{color:var(--erro);background:#FEF2F2;border-color:#FBD5D5}
details.etapas summary{color:var(--fraco)}
details.etapas ol{color:var(--suave)}

/* esqueleto no painel */
.esqueleto .topo{color:var(--roxo)}
.esqueleto .f{background:linear-gradient(90deg,#F1EFF9 0px,#FAF9FE 110px,#F1EFF9 220px);background-size:440px 100%;border-color:var(--linha)}
.esqueleto .f:before,.esqueleto .f:after{background:#E7E3F5}
.esqueleto .f.ativa,.esqueleto .f.feita{background:linear-gradient(160deg,#FFFFFF,#F3EFFF);border-color:#DCD3FB}
.esqueleto .f.ativa{border-color:#8B5CF6;box-shadow:0 0 0 3px rgba(139,92,246,.16)}
.esqueleto .f.ativa:before,.esqueleto .f.feita:before{background:#E4DEFD}
.esqueleto .f.ativa:after,.esqueleto .f.feita:after{background:linear-gradient(0deg,#8B5CF6,rgba(96,165,250,.45))}
.esqueleto .f span{color:var(--fraco)}
.esqueleto .f.ativa span,.esqueleto .f.feita span{color:#6D28D9}
.esqueleto .f.feita span:before{color:#8B5CF6}
`;

module.exports = { STYLES, TEMA, ICONE };
