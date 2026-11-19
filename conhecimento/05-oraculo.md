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

1. pega os `SEG_PROJETO` do robô (ex.: `Dados/ETL`);
2. junta os projetos de **outros clientes** com algum `SEG_PROJETO` igual;
3. as `FEATURE` desses projetos que este cliente ainda não tem são os assuntos;
4. conta em quantos clientes cada assunto roda; os 6 primeiros vão ao slide.

Sai só o assunto e a contagem. **Nome de outro cliente nunca vai para o
slide** — e a coluna `industria` não é usada porque às vezes traz nome.
Reescreva o assunto como oportunidade (ver 08) e diga o que tirou.

## Contexto da mão de obra

Sem o tempo manual do cliente, o `montar.py` imprime o bloco **MÃO DE OBRA**
com `objetivo`, `SISTEMA` e `FEATURE` do projeto e os itens entregues. Quem
gera o ATE propõe o tempo por item a partir disso e da conta (ver 02).
