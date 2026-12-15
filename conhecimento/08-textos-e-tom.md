# Textos e tom

Quem lê o ATE é a **diretoria do cliente**. Escreva resultado, não sistema.

## Regras

- Frase curta, verbo no começo ou número no começo.
- `**assim**` destaca: azul no escopo e nos títulos; negrito nas entregas e
  nos slides 7 e 8.
- **Não numere** tópicos (1., 2.) — a numeração é automática.
- Sem jargão de log: nada de "status code 500", "socket hang up", nome de
  tabela, nome de coluna, nome de função.
- Sem nome de pessoa do cliente, valor de contrato, mensalidade, ROI, contato.
- Sem nome de outro cliente. Nunca.

## Status → frase de entrega

| Status no banco | Frase no slide |
|---|---|
| `NOTA LANCADA COM SUCESSO` | notas fiscais lançadas no ERP, já conferidas com o pedido |
| `Arquivo enviado` | relatórios entregues à área de auditoria |
| `Request failed with status code 500` | (não é entrega — vai para "falhas de API detectadas") |

(exemplos fictícios)

A frase diz **só o que o status diz**. Não acrescente benefício que o dado não
sustenta.

## Prevenção (slide 6)

Destaque = número + o que ele mede + uma linha de contexto:

> **230** falhas de API detectadas
> Erros dos sistemas externos registrados automaticamente, sem parar a operação.

A faixa de baixo conta o que a equipe fez (vem do pedido): "Tratamento das
maiores causas de chamado: instabilidade de portal, queda da VPN…".

## Oportunidades (slide 8)

Cada item diz **o quê exatamente**, **como muda o fluxo**, **onde já roda**
e **para quem serve** — tudo tirado do bloco SEGMENTO do montar (o
`objetivo` dos robôs de outros clientes, já limpo). Até 4 itens, 2 a 3
linhas cada.

| Genérico (não use) | Detalhado |
|---|---|
| **Emissão de certificados/documentos** — em operação em 6 clientes | **Certificado Sanitário Internacional (MAPA)**: o robô lê a nota fiscal e o ERP, emite a DCPOA e o certificado no SigSif e preenche os anexos; a equipe só confere. Em operação em 6 clientes do segmento, para quem exporta produto de origem animal. |
| **Emissão de NF/OV** — em operação em 7 clientes | **Faturamento automático no ERP**: o robô lê os pedidos e emite e valida a NF de saída no TOTVS, SAP ou Sênior. Em operação em 7 clientes do segmento. |

Não acrescente o que o `objetivo` não diz. Item que não se encaixa no
cliente sai (ver [05](05-oraculo.md)).

## Tamanhos que cabem

| Onde | Limite prático |
|---|---|
| escopo (slide 2) | ~200 caracteres |
| item de entrega (slide 2) | 1 linha (~90 caracteres) |
| legenda/pílula (slide 3) | 1 linha cada (~32 / ~16 caracteres) |
| rótulo da tabela (slide 5) | ~60 caracteres (quebra em 2 linhas) |
| texto do destaque (slide 6) | ~110 caracteres |
| tópico dos slides 7 e 8 | 2 linhas |

Estourou? Reescreva mais curto — não diminua fonte.
