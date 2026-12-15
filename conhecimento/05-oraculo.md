# Oráculo

Fonte **obrigatória** dos textos do robô: escopo (slide 2), oportunidades no
segmento (slide 8) e o contexto da estimativa de mão de obra (slide 2). O
Oráculo substituiu o vault do Obsidian.

É o catálogo de robôs da Yank: tabelas `oraculo_*` no **mesmo banco MySQL**
que o gerador já lê (o `.env` de sempre). Quem lê é o `oraculo.py`, chamado
pelo `montar.py`. Para conferir à mão:

```
python oraculo.py "<cliente>" [--robo <código>]
```

## O que se lê (e o que nunca se lê)

| Tabela | Colunas usadas | Para quê |
|---|---|---|
| `oraculo_projeto` | `nome`, `objetivo`, `tabela_banco`, `usa_ia`, `plataforma`, `industria`, `seguimento_cliente` | escopo, robô → tabela → código |
| `oraculo_cliente` | `id`, `nome` | casar com o cliente do pedido |
| `oraculo_projeto_item` | `tipo`, `valor` (`SISTEMA`, `FEATURE`, `SEG_PROJETO`) | contexto da mão de obra, oportunidades |
| `oraculo_projeto_repositorio` | `url` | repositório do robô (commits dos slides 6–8) |

**Colunas `*_enc` nunca entram num SELECT** — valores de setup e mensalidade,
status, vigência e vencimento do contrato, observações, cancelado:

- o ATE não mostra contrato, mensalidade nem ROI;
- esta máquina não tem a `ORACULO_ENC_KEY`;
- ler contrato por fora do app pula a auditoria `LEITURA_SENSIVEL` do Oráculo.

O `oraculo.py` lista as colunas uma a uma (nada de `SELECT *`). Somente
leitura, como todo o banco (ver 09).

## Achar o robô

1. projeto do **mesmo cliente** (nome do Oráculo e da planilha casam palavra a
   palavra, como prefixo: "Cliente" casa "Cliente Exemplo");
2. com o **código** no começo do `nome` (`ABC01 — Lançamento de NF`), ou
3. sem código na planilha: pela **tabela** — igual à da planilha ou com o
   mesmo prefixo (`yank_000123` casa `yank_000123_filtros`). O código do
   projeto achado passa a ser o do robô.

Um projeto → usa. Dois → avisa e pede `--robo`. Nenhum → **pare e peça o
escopo** à gestora.

## Escopo: como condensar

- original = campo `objetivo` → ~200 caracteres, no máximo 2 linhas;
- fica: **ação + o que processa + sistema**;
- sai: etapas, volumetria, horário, "substitui processo manual" e **nome de
  cliente** (inclusive "cliente final: X") — o ATE é genérico;
- pode **resumir**; não pode acrescentar fato que não está no `objetivo`;
- mostre original e resumido lado a lado, com a origem: "Oráculo, projeto
  <nome> (id N), campo objetivo".

## Oportunidades no segmento

O assunto sozinho ("Emissão de certificados/documentos") é genérico demais
para a diretoria: que certificado? muda o quê? já existe? serve para nós?
Por isso o `oraculo.detalhar_oportunidades` leva o detalhe junto:

1. pega os `SEG_PROJETO` do robô (ex.: `Fiscal`);
2. junta os projetos de **outros clientes** com algum `SEG_PROJETO` igual;
3. as `FEATURE` desses projetos que este cliente ainda não tem são os assuntos;
4. para cada assunto: **o que os robôs fazem** (o `objetivo` deles, limpo),
   os **sistemas** que usam, **quais desses o cliente já usa**, em quantos
   clientes e robôs roda, e os **robôs do próprio cliente** com sistema em
   comum (pode já fazer parte do fluxo);
5. os 4 com mais clientes vão ao slide, com `REVISAR`.

O `montar.py` imprime isso no bloco **SEGMENTO (Oráculo)**. **Compare antes
de sugerir**: cada item do slide responde, em linguagem de diretoria,

- **o quê exatamente** — o documento, a operação e o sistema de mercado
  ("Certificado Sanitário Internacional emitido no SigSif/MAPA", não
  "emissão de certificados");
- **como muda o fluxo** — o que a equipe deixa de fazer à mão e o que passa a
  só conferir, dito pelo `objetivo` (nada além dele);
- **onde já roda** — "em operação em N clientes do segmento";
- **para quem serve** — a condição de encaixe ("para quem exporta produto de
  origem animal"). Se o cliente **não** se encaixa (outro ramo, outro
  sistema, já tem um robô que faz o mesmo), o item **sai** — e você diz à
  gestora o que tirou e por quê.

Limpeza (feita pelo script, confira mesmo assim): sai nome de cliente —
inteiro, a palavra distintiva e dentro de nome de sistema ("AcmeNet" para o cliente Acme),
inclusive com 1/l trocados —, cliente final, código de robô, volume
("~N consultas/dia", "(N lojas)") e assunto comercial (fornecedor anterior,
mensalidade). No slide, sistema só de mercado (SAP, TOTVS, SigSif); sistema
próprio de um cliente nunca. A coluna `industria` não é usada porque às vezes
traz nome.

## Contexto da mão de obra

Sem o tempo manual do cliente, o `montar.py` imprime o bloco **MÃO DE OBRA**
com `objetivo`, `SISTEMA` e `FEATURE` do projeto e os itens entregues. Quem
gera o ATE propõe o tempo por item a partir disso e da conta (ver 02).
