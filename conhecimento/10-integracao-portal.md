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

`services/agente.js` passa listas fixas ao Claude Code (em `-p`, o que
estiver fora da lista é negado sem perguntar):

| Pode | Não pode |
|---|---|
| Read, Glob, Grep (repositório, pasta da conversa, vault) | WebFetch, WebSearch |
| `python montar.py / gerar.py / execucoes.py / glpi_sla.py / probe.py` | git, curl, rm, qualquer outro comando |
| Edit/Write de dados (params da conversa; `-local.json` com aprovação da gestora) | editar `.py`, `.md`, `.env`, `.pptx`, `.xlsx` |

Instruções extras só da tela (`--append-system-prompt`): responder curto,
uma pergunta por vez, sem git (o repositório é atualizado por quem mantém o
portal), comandos sempre na forma `python <script>.py ...`, sem scripts
auxiliares.

## Instalar no portal

1. copiar `portal/sites/gerador-ate/` para `sites/gerador-ate/`;
2. no ambiente do portal:
   ```
   GERADOR_ATE_DIR=<pasta deste repositório, com .env, planilha e -local.json>
   GERADOR_ATE_CLAUDE=<caminho do claude, se não estiver no PATH>
   GERADOR_ATE_VAULT=<pasta do vault>          # opcional se houver Obsidian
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
