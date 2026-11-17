/**
 * Tema visual do chat do Gerador de ATE: escuro, roxo e azul.
 *
 *   STYLES  base da página (layout, chat, painel, botões)
 *   TEMA    recolore as telas de carregamento (carregamento.js), que nasceram
 *           num balão claro — vem DEPOIS do CSS delas, para valer por cima.
 *
 * Cores em variáveis no :root; o gradiente roxo -> azul é a assinatura.
 */

const STYLES = `
:root{
  --roxo:#8B5CF6;--roxo-forte:#7C3AED;--azul:#3B82F6;--ciano:#22D3EE;
  --grad:linear-gradient(135deg,#7C3AED 0%,#6366F1 50%,#3B82F6 100%);
  --fundo:#0B0A1A;--fundo-2:#120F28;
  --vidro:rgba(255,255,255,.045);--vidro-2:rgba(255,255,255,.07);
  --linha:rgba(255,255,255,.09);--linha-forte:rgba(139,92,246,.45);
  --texto:#ECEAF8;--suave:#A7A3C2;--fraco:#77738F;
  --ok:#34D399;--alerta:#FBBF24;--erro:#F87171;
  --raio:16px;
}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;font-family:'Segoe UI Variable','Segoe UI',Inter,system-ui,-apple-system,sans-serif;color:var(--texto);
  background:
    radial-gradient(900px 520px at 8% -10%,rgba(124,58,237,.28),transparent 60%),
    radial-gradient(800px 520px at 100% 110%,rgba(59,130,246,.22),transparent 60%),
    var(--fundo);
  display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
::selection{background:rgba(139,92,246,.45)}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:rgba(255,255,255,.10);border-radius:10px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:rgba(139,92,246,.45);background-clip:padding-box}

/* ------------------------------------------------------------ topo */
.header-nav{display:flex;justify-content:space-between;align-items:center;padding:12px 22px;flex:none;
  background:rgba(11,10,26,.6);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--linha)}
.marca-topo{display:flex;align-items:center;gap:10px;font-weight:600;font-size:15px;letter-spacing:.2px}
.marca-topo i{width:28px;height:28px;border-radius:9px;background:var(--grad);display:inline-flex;align-items:center;justify-content:center;
  font-style:normal;font-size:14px;box-shadow:0 6px 18px rgba(124,58,237,.45)}
.marca-topo span{background:linear-gradient(90deg,#C4B5FD,#93C5FD);-webkit-background-clip:text;background-clip:text;color:transparent}
.nav-acoes{display:flex;gap:8px}
.home-button{color:var(--texto);text-decoration:none;font-size:13.5px;padding:7px 14px;border-radius:999px;background:var(--vidro);
  border:1px solid var(--linha);cursor:pointer;font-family:inherit;transition:all .2s ease}
.home-button:hover{background:var(--vidro-2);border-color:var(--linha-forte)}
body.embed .header-nav{display:none}

/* ------------------------------------------------------------ layout */
.app{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 400px;min-height:0;gap:0}
.chat{display:flex;flex-direction:column;min-height:0}
.mensagens{flex:1;overflow-y:auto;padding:28px 28px 12px;scroll-behavior:smooth}
.msg{max-width:800px;margin:0 auto 18px;display:flex;gap:12px;animation:yentra .25s ease}
.msg .av{flex:none;width:34px;height:34px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700}
.msg.agente .av{background:var(--grad);color:#fff;box-shadow:0 6px 18px rgba(99,102,241,.35)}
.msg.voce{flex-direction:row-reverse}
.msg.voce .av{background:var(--vidro-2);border:1px solid var(--linha);color:var(--suave)}

/* ------------------------------------------------------------ balões */
.balao{background:var(--vidro);border:1px solid var(--linha);border-radius:4px var(--raio) var(--raio) var(--raio);padding:12px 16px;
  font-size:14.5px;line-height:1.6;min-width:0;overflow-wrap:anywhere;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.msg.voce .balao{background:var(--grad);border:0;color:#fff;border-radius:var(--raio) 4px var(--raio) var(--raio);white-space:pre-wrap;
  box-shadow:0 10px 28px rgba(99,102,241,.28)}
.balao p{margin:0 0 8px}.balao p:last-child{margin-bottom:0}
.balao strong{color:#fff}
.balao ul,.balao ol{margin:4px 0 8px;padding-left:20px}
.balao li::marker{color:var(--roxo)}
.balao code{background:rgba(139,92,246,.16);color:#DDD6FE;padding:1px 6px;border-radius:6px;font-size:13px}
.balao table{border-collapse:separate;border-spacing:0;margin:8px 0;font-size:13px;border:1px solid var(--linha);border-radius:10px;overflow:hidden}
.balao td,.balao th{padding:6px 10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--linha)}
.balao tr:last-child td{border-bottom:0}
.balao th{background:rgba(139,92,246,.14);color:#DDD6FE;font-weight:600}
.balao td.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.balao h3,.balao h4{margin:12px 0 4px;font-size:14.5px;color:#C4B5FD}
.balao pre.formula{background:rgba(0,0,0,.28);border:1px solid var(--linha);border-radius:10px;padding:10px 12px;font-size:12.5px;
  overflow-x:auto;margin:6px 0 8px;color:#C7D2FE}
.digitando{color:var(--suave);font-size:13px}

/* ------------------------------------------------------------ boas-vindas */
.boasvindas{max-width:760px;margin:6vh auto 0;text-align:center;color:var(--suave)}
.boasvindas .selo{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#C4B5FD;background:rgba(139,92,246,.12);
  border:1px solid rgba(139,92,246,.3);border-radius:999px;padding:4px 12px;margin-bottom:18px}
.boasvindas h1{color:var(--texto);font-size:34px;line-height:1.15;margin:0 0 10px;font-weight:650;letter-spacing:-.4px}
.boasvindas h1 span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.boasvindas p{font-size:14.5px;line-height:1.6;margin:0 auto;max-width:560px}
.sugestoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:26px auto 0;max-width:720px}
.sugestoes button{background:var(--vidro);border:1px solid var(--linha);border-radius:14px;padding:14px;font-size:13.5px;color:var(--texto);
  cursor:pointer;font-family:inherit;text-align:left;line-height:1.4;transition:all .2s ease}
.sugestoes button:hover{border-color:var(--linha-forte);background:rgba(139,92,246,.10);transform:translateY(-2px);
  box-shadow:0 10px 26px rgba(124,58,237,.18)}

/* ------------------------------------------------------------ entrada */
.entrada{flex:none;padding:10px 28px 20px}
.caixa{max-width:800px;margin:0 auto;display:flex;gap:10px;align-items:flex-end;background:rgba(18,15,40,.85);border:1px solid var(--linha);
  border-radius:20px;padding:8px 8px 8px 14px;transition:border-color .2s ease,box-shadow .2s ease;
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.caixa:focus-within{border-color:var(--linha-forte);box-shadow:0 0 0 4px rgba(139,92,246,.15),0 12px 34px rgba(59,130,246,.12)}
.caixa textarea{flex:1;border:0;resize:none;font:inherit;font-size:14.5px;padding:8px 2px;max-height:180px;outline:none;color:var(--texto);background:transparent}
.caixa textarea::placeholder{color:var(--fraco)}
.caixa button{background:var(--grad);color:#fff;border:0;border-radius:14px;height:40px;padding:0 18px;font-weight:600;cursor:pointer;
  font-family:inherit;font-size:14px;display:inline-flex;align-items:center;gap:6px;box-shadow:0 8px 20px rgba(99,102,241,.35);
  transition:transform .15s ease,filter .15s ease}
.caixa button:hover{filter:brightness(1.1);transform:translateY(-1px)}
.caixa button[disabled]{background:rgba(255,255,255,.08);box-shadow:none;color:var(--fraco);cursor:not-allowed;transform:none}
.nota{max-width:800px;margin:8px auto 0;font-size:11.5px;color:var(--fraco);text-align:center}

/* ------------------------------------------------------------ painel */
.painel{overflow-y:auto;padding:22px;background:rgba(255,255,255,.025);border-left:1px solid var(--linha)}
.painel h2{font-size:13px;margin:0 0 6px;text-transform:uppercase;letter-spacing:1.2px;color:var(--suave);font-weight:600}
.painel .vazio{color:var(--fraco);font-size:13px;line-height:1.55}
.baixar{display:flex;align-items:center;justify-content:center;gap:8px;margin:12px 0 16px;background:var(--grad);color:#fff;text-decoration:none;
  padding:11px 14px;border-radius:12px;font-weight:600;font-size:14px;box-shadow:0 10px 24px rgba(99,102,241,.32)}
.baixar:hover{filter:brightness(1.1)}
.slides figure{margin:0 0 14px}
.slides img{width:100%;border-radius:10px;border:1px solid var(--linha);display:block;cursor:zoom-in;transition:transform .2s ease,box-shadow .2s ease}
.slides img:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(0,0,0,.4),0 0 0 1px var(--linha-forte)}
.slides figcaption{font-size:11.5px;color:var(--fraco);margin-top:5px}
.ficha{border:1px solid var(--linha);background:var(--vidro);border-radius:14px;padding:12px 14px;margin:0 0 22px;font-size:13px}
.ficha h3{font-size:11.5px;margin:0 0 8px;color:var(--suave);font-weight:600;text-transform:uppercase;letter-spacing:1px}
.ficha h3 span{text-transform:none;letter-spacing:0;color:var(--fraco)}
.ficha dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0}
.ficha dt{color:var(--fraco)}.ficha dd{margin:0;font-weight:600}
.ficha dd.falta{color:var(--alerta);font-weight:400}

/* ------------------------------------------------------------ controles */
.opcoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.opcoes button{background:rgba(139,92,246,.10);border:1px solid rgba(139,92,246,.45);color:#DDD6FE;border-radius:999px;padding:7px 15px;
  font-size:13.5px;cursor:pointer;font-family:inherit;font-weight:600;transition:all .15s ease}
.opcoes button:hover{background:var(--grad);border-color:transparent;color:#fff}
.opcoes button[disabled]{opacity:.4;cursor:default;background:transparent;color:var(--suave)}
.opcoes input{width:120px;padding:7px 12px;border:1px solid var(--linha);border-radius:10px;font:inherit;font-size:14px;
  background:rgba(0,0,0,.25);color:var(--texto);outline:none}
.opcoes input:focus{border-color:var(--linha-forte)}
.opcoes label{font-size:13px;color:var(--suave);align-self:center}
.rapida{display:inline-block;margin-top:10px;font-size:11.5px;color:#A5F3FC;background:rgba(34,211,238,.10);border:1px solid rgba(34,211,238,.25);
  border-radius:999px;padding:2px 10px}
.zoom{position:fixed;inset:0;background:rgba(6,5,16,.85);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;z-index:50;padding:24px}
.zoom img{max-width:100%;max-height:100%;border-radius:12px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
@media (max-width:900px){.app{grid-template-columns:1fr}.painel{border-left:0;border-top:1px solid var(--linha)}
  .mensagens{padding:18px 14px 8px}.entrada{padding:8px 14px 14px}.boasvindas h1{font-size:26px}}
`;

const TEMA = `
/* vinheta */
.vinheta{background:radial-gradient(900px 500px at 30% 20%,rgba(124,58,237,.35),transparent 60%),
  radial-gradient(800px 500px at 80% 90%,rgba(59,130,246,.28),transparent 60%),#0B0A1A}
.vinheta h1 span{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.vinheta p{color:var(--suave)}
.vinheta .trilho{background:rgba(255,255,255,.08)}
.vinheta .trilho i,.carregador .barra i{background:linear-gradient(90deg,transparent,#8B5CF6,#60A5FA,transparent)}

/* deck animado */
.deck .s{background:#1A1638;border-color:rgba(139,92,246,.45);box-shadow:0 6px 16px rgba(0,0,0,.35)}
.deck .s i{background:rgba(196,181,253,.35)}
.deck .s b:nth-child(1){background:#8B5CF6}
.deck .s b:nth-child(2){background:#6366F1}
.deck .s b:nth-child(3){background:#60A5FA}

/* carregador no balão */
.carregador .etapa{color:var(--texto)}
.carregador .sub{color:var(--suave)}
.carregador .tempo{background:rgba(139,92,246,.16);color:#DDD6FE}
.carregador .barra{background:rgba(255,255,255,.07)}
.trilha .p{color:var(--fraco)}
.trilha .p .o{border-color:rgba(255,255,255,.18);background:transparent}
.trilha .p.feita{color:var(--suave)}
.trilha .p.feita .o{background:var(--grad);border-color:transparent}
.trilha .p.atual{color:#C4B5FD}
.trilha .p.atual .o{border-color:#8B5CF6;background:rgba(139,92,246,.18)}
.trilha .p.atual .o:after{background:#A78BFA}
.trilha .l{background:rgba(255,255,255,.12)}
.trilha .l.feita{background:linear-gradient(90deg,#8B5CF6,#60A5FA)}
@keyframes ypulso{0%,100%{box-shadow:0 0 0 0 rgba(139,92,246,.5)}50%{box-shadow:0 0 0 5px rgba(139,92,246,0)}}
.dica{color:var(--suave);background:rgba(0,0,0,.2);border:1px dashed rgba(255,255,255,.12)}
.dica b{color:#C4B5FD}
.pronto{color:#6EE7B7;background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.25)}
.pronto.erro{color:#FCA5A5;background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.25)}
details.etapas summary{color:var(--fraco)}
details.etapas ol{color:var(--suave)}

/* esqueleto no painel */
.esqueleto .topo{color:#C4B5FD}
.esqueleto .f{background:linear-gradient(90deg,rgba(255,255,255,.04) 0px,rgba(255,255,255,.09) 110px,rgba(255,255,255,.04) 220px);
  background-size:440px 100%;border-color:var(--linha)}
.esqueleto .f:before,.esqueleto .f:after{background:rgba(255,255,255,.07)}
.esqueleto .f.ativa,.esqueleto .f.feita{background:linear-gradient(160deg,#241C52,#121A3A);border-color:rgba(139,92,246,.35)}
.esqueleto .f.ativa{border-color:#8B5CF6;box-shadow:0 0 0 3px rgba(139,92,246,.22)}
.esqueleto .f.ativa:after,.esqueleto .f.feita:after{background:linear-gradient(0deg,#8B5CF6,rgba(96,165,250,.35))}
.esqueleto .f span{color:var(--fraco)}
.esqueleto .f.ativa span,.esqueleto .f.feita span{color:#A5B4FC}
.esqueleto .f.feita span:before{color:#A78BFA}
`;

module.exports = { STYLES, TEMA };
