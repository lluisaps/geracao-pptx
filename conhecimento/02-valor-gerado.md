# Valor gerado

O ATE mostra **valor de negócio**: quanto trabalho o robô tirou da equipe do
cliente e quanto isso vale. Tudo aqui é **estimativa** e o slide diz isso.

## As contas

```
itens processados = total de execuções do trimestre (banco, todos os status)
itens entregues   = execuções com status de SUCESSO (ver 07)
horas poupadas    = itens entregues × minutos manuais por item ÷ 60
dias úteis        = horas poupadas ÷ 8
economia          = horas poupadas × custo/hora da equipe
```

No slide, os dias saem como **"≈ N dias de 8 h"**, sempre com a base. Abaixo
de 10 dias, com uma casa (14,5 h → "≈ 1,8 dias de 8 h"). Arredondar para
"≈ 2 dias úteis" ao lado de "15 h" parecia conta errada para quem lê.

- **Exceção de negócio não entra nas horas**: não foi trabalho poupado.
- **Tempo manual e custo/hora são do cliente.** Vêm do cabeçalho do pedido e
  vão para o `valor-local.json`, por código de robô.
- **Sem o dado do cliente, entra a REFERÊNCIA BASE — sempre como
  estimativa.** O bloco `_referencia` do `valor-local.json` (local) guarda o
  tempo e o custo de um cliente com dados reais. O `montar.py` completa só o
  campo que faltar, grava `valor_gerado.origem` e `estimativa_base`, e o
  slide mostra "estimativa" no cartão de horas, "(referência base)" no de
  economia, o subtítulo do slide 3 e a nota de rodapé. Campo informado pelo
  cliente nunca é trocado pela referência.
- **Quem gera o ATE avisa a gestora**, com a conta, no padrão: *"Nesse slide
  ainda não tenho o tempo manual e o custo/hora do cliente, então fiz um
  cálculo base com 1,5 min por item e R$ 5,45/h (referência de um cliente
  com dados reais: 400 itens/dia por colaborador, salário de R$ 1.200 ÷
  220 h/mês) e estimei N h ≈ D dias úteis e R$ X. Quando o cliente informar,
  eu troco."*

### Mão de obra estimada pelo Oráculo (tempo manual por robô)

A referência base é um tempo só para todos os robôs. Quando o cliente não
informou o tempo manual, **quem gera o ATE estima o tempo do robô** a partir
do que o Oráculo diz que ele faz (bloco **MÃO DE OBRA** do `montar.py`:
`objetivo`, `SISTEMA`, `FEATURE`, itens entregues — ver 05):

1. descreva o trabalho manual que **um item entregue** substitui (ex.: abrir o
   sistema, localizar o registro, baixar, conferir, lançar no destino);
2. proponha os minutos por item com essa decomposição e a conta completa:
   `itens × min ÷ 60 = h` · `h ÷ 8 = dias úteis` · `h × custo/hora = R$`;
3. mostre ao lado a conta com a referência base (1,5 min), para comparação;
4. **só depois do ok da gestora** grave no `valor-local.json`:

```json
"ABC01": {
  "minutos_por_item": 3,
  "estimado": ["minutos_por_item"],
  "origem_estimativa": "estimados pela equipe Yank a partir do escopo do robô"
}
```

Com `estimado`, o slide continua marcando **estimativa** e a nota de rodapé
diz a origem. O custo/hora sem dado do cliente segue na referência base.
Número informado pelo cliente sempre substitui a estimativa (tire o campo de
`estimado`). Nunca use valor de contrato do Oráculo (mensalidade, setup) nessa
conta — ver 05 e 09.

### A referência base (como foi calculada)

```
tempo manual  = 1,5 min por item           (1 colaborador faz 400 itens/dia)
custo/hora    = R$ 1.200 ÷ 220 h/mês       (CLT 44 h/semana) = R$ 5,45/h
conferência   = 400 itens × 1,5 min = 10 h/dia = 220 h ÷ 22 dias úteis  ✓
custo/item    = 1,5 min × R$ 5,45/h = R$ 0,136
```

O salário é sem encargos: a economia é conservadora. Se o cliente informar o
custo com encargos, ele vale no lugar.
- Se o número foi combinado internamente e não veio do cliente, preencha
  `valor_gerado.origem` (ex.: "estimados pela equipe Yank") — a nota de rodapé
  muda de acordo.

## valor-local.json (local, fora do git)

```json
{
  "ABC01": {
    "minutos_por_item": 4,
    "custo_hora": 55,
    "entregas": {
      "<STATUS DE SUCESSO EXATO>": "<frase de negócio, sem o número>"
    }
  }
}
```

Com `entregas` preenchido, só os status listados contam como itens entregues,
cada um com a frase dele. Sem isso, entra todo status de sucesso com texto
cru e `REVISAR` — proponha as frases (só o que o status diz) e grave **depois
que a gestora aprovar**.

## Disponibilidade

Não existe registro confiável de "robô fora do ar": as tabelas de
monitoramento do banco pararam em 2022, e o intervalo entre execuções não
serve (os robôs rodam por demanda — dia sem execução é dia sem demanda).

Estimativa pelo GLPI (`glpi_sla.disponibilidade`):

- contam os chamados de **Sustentação** (Correção, Análise), da abertura à
  solução, do nó do robô ou do ambiente do cliente;
- **Monitoramento não conta** (checagem de rotina);
- chamados de outros robôs do mesmo cliente ficam de fora;
- faixas sobrepostas se juntam; base = horas corridas do período (24x7);
- sai também **mês a mês** (o "Julho 99,8%, agosto 99,9%" que a gestora
  pediu), na linha de baixo do cartão do slide 4 e na coluna do slide 3.

Percentual **arredondado para baixo** (99,99 → 99,9%): 100% só sem nenhuma
parada. Quem tiver número melhor (healthcheck) põe em
`disponibilidade.percentual` com `disponibilidade.fonte`.

## Formato dos números

- milhar com ponto: `96.878`;
- dinheiro curto: `R$ 950`, `R$ 53,2 mil`, `R$ 1,4 mi`;
- percentual com uma casa, piso: `99,9%`.
