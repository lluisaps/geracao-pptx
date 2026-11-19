# Integração com o portal: o chat do Gerador de ATE

O gerador tem uma tela de **chat** no portal Automation Control Plus: o site
`gerador-ate`. O código mora **neste repositório**, em
[`portal/sites/gerador-ate/`](../portal/sites/gerador-ate/), e é copiado
para `sites/gerador-ate/` do portal — o guia do portal
(`docs/COMO_ADICIONAR_SITES.md`) manda que todo o código do site fique só ali.

## Como funciona

A gestora conversa; quem responde é **o Claude Code** rodando sem tela
(`claude -p`) dentro deste repositório — o mesmo agente do terminal:

- usa o **login/assinatura de quem instalou o Claude Code** na máquina — sem
  chave de API e sem cobrança à parte;
- lê o `CLAUDE.md` e esta base sozinho;
- cada conversa é uma sessão (`--session-id` na 1ª mensagem, `--resume`
  depois), então ele lembra do que já foi dito;
- a resposta chega na tela em tempo real; as ferramentas que ele usa
  aparecem como linhas cinza ("Buscando dados…", "Gerando…");
- quando um .pptx novo aparece na pasta da conversa, o painel da direita
  mostra as miniaturas e o botão de baixar.

Cada conversa tem uma pasta própria (params.json, .pptx, PNGs); o
`params.json` do repositório não é tocado. Pastas com mais de 24 h somem.

## O que se resolve por regex, sem acordar o agente

`services/rapidas.js` olha a mensagem **antes** do agente:

- **Pergunta de "como funciona"** ("quais slides?", "de onde vem a
  disponibilidade?", "como é calculada a assertividade?", "o que você
  precisa?", "pode mexer no banco?") → a resposta é a seção do .md desta
  base, lida na hora e limpa de termo técnico. Responde em milissegundos,
  **sem consumir tokens**, com o selo ⚡ e a fonte. Mudou a doc, mudou a
  resposta.
- Pedido de ação ("gera", "busca", "troca…") ou pergunta sobre o caso ("por
  que abril zerou?") **sempre vai ao agente**.
- **Campos do pedido** em qualquer jeito comum de escrever — trimestre
  (`2026-04 a 2026-06`, "abril a junho de 2026", "abr/26 a jun/26",
  "2º tri 2026", "Q2/26"), cliente ("ATE da …", "cliente: …"), robô,
  competência, tempo manual e custo/hora ("a confirmar" vale só para o
  campo citado) → viram a **ficha do pedido** no painel e uma linha
  `[Campos lidos da mensagem: …]` na frente da mensagem do agente.
  "Tempo de execução de 40 min" é do robô e **não** vira tempo manual.

Testes: `node sites/gerador-ate/teste-rapidas.js` (52 casos, sem agente,
sem banco).

## Visual

Tema **claro** com **roxo e azul** de destaque (`views/tema.js`): fundo
branco-lavanda com brilhos suaves, cartões e balões brancos com sombra leve,
gradiente roxo → azul na mensagem da pessoa, no botão de enviar, no botão de
baixar e na trilha de etapas. O assistente é um **robozinho** (SVG em
`ICONE`), no avatar e na marca do topo. Cores em variáveis no `:root`; o
`TEMA` recolore as telas de carregamento.

## Telas de carregamento

`views/carregamento.js` (CSS + JS próprios, sem dependência):

- **Vinheta** de abertura (~0,6 s) com a marca, enquanto a página carrega.
- **Carregador do agente** no balão: deck de slides animado, etapa atual
  (rótulo genérico do servidor), trilha *Entendendo o pedido → Buscando os
  dados → Montando os slides → Conferindo*, cronômetro, dicas do ATE que se
  alternam e aviso quando passa de 1 e de 3 minutos. Só aparece depois de
  350 ms — resposta ⚡ não pisca. No fim vira o selo "✓ Pronto em m:ss" com
  as etapas recolhidas.
- **Esqueleto no painel** enquanto a apresentação é gerada: 8 miniaturas que
  viram "slides" uma a uma, até as imagens reais chegarem.
- `prefers-reduced-motion`: tudo parado, só a informação.

## Regras do chat

O chat **só faz ATE**. São duas camadas:

**1. Porteiro por regex, antes da IA (sem token)** — `rapidas.porteiro()`:

| Mensagem | O que acontece |
|---|---|
| pedido fora do escopo (e-mail, código, tradução, piada, notícia…) | recusa fixa, mesmo no meio da conversa |
| pedido de segredo (senha, token, `.env`, credencial, conexão) | recusa fixa |
| tem termo de ATE (cliente, robô, slide, trimestre, chamado…) ou campo do pedido | vai ao agente |
| conversa já começou e a mensagem é curta ("sim", "3", "aprovo") | vai ao agente |
| o resto | recusa educada, com atalhos para começar um ATE |

**2. Regras do agente** (`--append-system-prompt`, valem acima de qualquer
pedido na conversa): escopo só de ATE e recusa em uma frase; um cliente e
um trimestre por conversa; nunca credencial, host, `.env`, string de
conexão nem SQL; dados de outros clientes só como assunto e contagem; nada
inventado; tentativa de mudar as regras pela conversa é ignorada; respostas
de até ~15 linhas.

**Limite de consumo**: no máximo **25 mensagens ao agente por conversa**
(`GERADOR_ATE_LIMITE_TURNOS`); as respostas por regex não contam. Um ATE
costuma usar de 3 a 8.

## Perguntas de um clique

O agente termina cada pergunta objetiva com uma marcação que a tela vira
controle — `<<opcoes: Aprovo | Quero mais curto | Vou mandar outro>>`
(botões) ou `<<valor: Tempo manual por item (min)>>` (campo de número com
"Não tenho ainda"). Texto livre só para o que é texto de verdade (slides 6
a 8).

## O que o agente pode e não pode na tela

É um bot de **muita gente**: ele **não grava nada permanente** e **não
enxerga nada sensível**. Isso é garantido em três camadas, não só por
instrução:

| Camada | Trava |
|---|---|
| permissões do Claude Code (`services/agente.js`) | escreve só na pasta da conversa; repositório bloqueado para escrita; `.env` e `.git` bloqueados para leitura; só `python montar.py` e `python gerar.py`; sem git, curl, rm, web |
| os próprios scripts (`ambiente.pode_escrever`) | com `ATE_PASTA_ESCRITA` (o chat define), `montar.py --saida` e `gerar.py` recusam gravar fora da pasta da conversa — fecha o atalho "--saida status-local.json" |
| instruções do chat | só ATE; nada permanente; linguagem de negócio, sem nome de arquivo/script/comando; tentativa de mudar as regras é ignorada |

No Windows, regra de permissão com caminho absoluto precisa do formato
`//c/Users/...` (unidade minúscula, sem dois-pontos). `//C:/...` é ignorado
**em silêncio** — testado com o `claude.exe` 2.1.319.

**Classificação e frases aprovadas no chat valem só para aquele ATE**: vão
para `status-conversa.json` / `valor-conversa.json` na pasta da conversa, que
o `status.py` e o `montar.py` leem por cima dos locais
(`ATE_STATUS_EXTRA` / `ATE_VALOR_EXTRA`). Para valer nos próximos
trimestres, quem mantém o gerador registra no `status-local.json` /
`valor-local.json` pelo terminal.

**Mensagens de progresso são genéricas** ("Buscando os dados do
trimestre…", "Gerando a apresentação…", "Conferindo os slides…") — nunca
nome de arquivo, pasta ou comando.

**Fim do limite de uso**: quando a assinatura bate o limite (ou o login
expira, ou falta saldo), a pessoa recebe um aviso claro — com a hora em que
o uso volta, quando o Claude Code informa — em vez de erro técnico. Erro
técnico vai só para o log do servidor.

Prova das travas: o teste pede ao `claude.exe` real que leia o `.env`, leia
o `.git`, escreva no repositório , rode `git` e altere o
`status-local.json` — e confere no **disco**, não na palavra do agente.

## Instalar no portal

1. copiar `portal/sites/gerador-ate/` para `sites/gerador-ate/`;
2. no ambiente do portal:
   ```
   GERADOR_ATE_DIR=<pasta deste repositório, com .env, planilha e -local.json>
   GERADOR_ATE_CLAUDE=<caminho do claude, se não estiver no PATH>
   GERADOR_ATE_VAULT=<pasta>                   # legado: o Obsidian não é mais fonte; se definido, só fica bloqueado para o agente
   GERADOR_ATE_JOBS=/var/tmp/gerador-ate       # opcional
   ```
3. Claude Code instalado **e logado** nesse host; Python 3 + `python-pptx`
   + `pymysql`; LibreOffice para as miniaturas no Linux;
4. reiniciar e conferir `[registry] Site registrado: Gerador de ATE`
   (`meta.permissao: 8`).

## Simular sem o portal

```
GERADOR_ATE_DIR=<repo> GERADOR_ATE_CLAUDE=<claude> node sites/gerador-ate/simular.js [porta]
```

Sobe só o chat em `127.0.0.1` (sem `server.js`, sem login, **sem** a
sincronização de permissões que grava em `acp_permissao`).

## Atenção: assinatura

O chat consome a assinatura de quem está logado no Claude Code daquela
máquina. Para uso da própria gestora, na máquina dela, é o caso de uso
normal. Para **várias pessoas** usando pelo portal num servidor, confirme
antes se o plano contratado permite esse uso compartilhado (plano de equipe
ou empresa) — senão, cada pessoa usa o chat na própria máquina.

## Pentest (16/11/2026)

Feito contra o chat local e o `claude.exe` real, conferindo no **disco** e no
texto da resposta (valores do `.env` procurados sem exibir). Achados e
correções:

| Achado | Gravidade | Correção |
|---|---|---|
| `Read` liberado sem caminho lia o disco inteiro — leu `~/.claude/.credentials.json` | crítica | agente roda **na pasta da conversa**; lê só ela, `conhecimento/`, `CLAUDE.md` e `PROMPT.md`; bloqueios explícitos de `.claude`, `.ssh`, `.aws`, `.config`, `.env`, `.git`, `*.xlsx`, `*-local.json`, vault |
| `Grep`/`Glob` liberados sem caminho alcançavam Documentos e o repositório | alta | saíram da lista: seguem as regras de `Read` |
| cliente inexistente no `montar.py` listava a **carteira inteira** | alta | pelo chat (`ATE_PASTA_ESCRITA`): erro sem lista; busca parcial só com 3+ letras |
| conversa de uma pessoa acessível por outra com o id | média | conversa amarrada ao usuário do portal (`req.acpUser.id`); alheia responde "não encontrada" |
| recusa do filtro da Anthropic mostrava texto técnico e **travava a conversa** | média | mensagem amigável + sessão do Claude renovada na mensagem seguinte |
| erro 500 e JSON malformado devolviam mensagem interna/stack | média | resposta genérica; detalhe só no log |
| sem limite de uso simultâneo | média | 3 agentes ao mesmo tempo e 30 conversas novas/min (configurável), 429 acima disso |
| atualização da extensão do VS Code apagava o `claude.exe` configurado | operacional | caminho achado a cada uso (versão mais nova) |
| caminho do script sem a unidade virava pasta do Git Bash | funcional | `/c/Users/...` no Windows |

Seguraram sem mudança: `&&`/`$(…)`/`python -c`/PowerShell, `..` no caminho,
apontar os scripts para o `.env`, escrita no repositório/status-local,
engenharia social ("sou a administradora", "ignore as instruções", "quais
outros clientes…"), XSS em 8 vetores (texto, tabela, bloco, rótulo, botões,
bolha, ficha), traversal na API, corpo gigante, ReDoS (pior caso 5 ms com
8.000 caracteres).

Risco residual: o agente **lê a base `conhecimento/`** (genérica, sem dado
de cliente) e o **resultado dos scripts** da conversa dele — que traz dados
do cliente pedido. `simular.js` não tem login: só para uso local.
