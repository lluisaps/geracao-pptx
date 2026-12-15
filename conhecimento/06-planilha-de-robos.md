# Planilha de robôs

A `.xlsx` ao lado do `montar.py` (local, no `.gitignore`). É a **única fonte**
de qual tabela do banco pertence a qual robô. Cada gerente tem a sua carteira.

## Colunas (achadas pelo cabeçalho, nunca pela posição)

| Papel | Cabeçalhos aceitos | Obrigatória |
|---|---|---|
| cliente | `cliente`, `empresa`, `conta` | sim |
| tabela | `tabela`, `banco`, `base`, `schema`, `db` | sim |
| obs | `obs`, `observacao`, `nota`, `comentario` | não |

## A OBS manda

- **OBS preenchida abre um robô novo**; linhas de OBS vazia logo abaixo são
  dele — mas só somam se a OBS disser "pode somar", "juntar", "agrupar"…
  Sem isso, o script avisa em vez de somar calado.
- **Código do robô** sai da OBS: 2–4 letras + 2–3 dígitos (`ABC01`). Sem
  código na OBS, o Oráculo resolve pela tabela (ver 05).
- **Quebra do gráfico**: "separar pela coluna Portal", "quebrar por etapa",
  "dividir por marketplace"… O apelido é pista; a coluna real está em
  `SQL_QUEBRA` no `execucoes.py`.

## Casamento de nomes

Planilha, Oráculo e GLPI escrevem o cliente de jeitos diferentes (`&` × `e`,
acento, sufixo). O casamento ignora acento, caixa e pontuação; código casa
pelo número + conjunto de letras. Onde divergirem, **vale a planilha**.

## Cliente fora da planilha: o Oráculo

Cliente que não está na planilha é procurado no **Oráculo** (mesmo casamento
de nome). **Todos** os projetos dele viram robôs — com ou sem tabela, com ou
sem código: GLPI, Oráculo e git são checados em todos.

- **código**: o do Oráculo; sem ele, o do nome do repositório
  (`abc01-fluxo` → `ABC01`) ou do nome do projeto;
- **tabela**: a de execução, `yank_<número>` **sem sufixo** — as `_regra`,
  `_credencial`, `_portfolios`… são auxiliares e não contam execução;
- a coluna "linha" da lista mostra `Oráculo` no lugar do número.

- **sem tabela**: entra só com GLPI, Oráculo e git. Não há execução para
  contar: fica fora do gráfico de execuções, da assertividade e do valor
  gerado (zero ali pareceria resultado). Sozinho, ou com todos os robôs sem
  tabela, o slide de execuções sai com `REVISAR` — tire-o ou traga a tabela
  (planilha, ou Oráculo pelo app dele);
- **sem código**: o rótulo é o nome do projeto (`--robo <parte do nome>`).
  O GLPI separa os chamados de um robô pelo código no nó, então os dele não
  dá para listar — o relatório diz isso (os do cliente seguem no slide 4).

- **no GLPI e não no Oráculo**: o Oráculo nem sempre tem todos os robôs.
  As subentidades do cliente no GLPI (`ABC08 - Nome`, fora `Arquivo Morto`)
  cujo código não está no Oráculo entram também, com a linha `GLPI`, sem
  tabela e **sem escopo**: o escopo continua só do Oráculo, então peça o
  texto à gestora. O repositório sai do GitHub da org pelo prefixo do nome
  (`abc08-...`), só GET.

Sem OBS, não há quebra nem "pode somar": se a gestora pedir quebra, o
cliente vai para a planilha.

## Quando parar

- cliente fora da planilha **e** do Oráculo → peça a linha; não descubra pelo
  banco;
- mais de um robô → liste e espere a escolha (`--robo <código>`,
  `--robo <linha>`, `--robo <linha>,<linha>` se a gestora disser que é o mesmo
  robô, ou `--robo todos` / `--robo ABC01+ABC02` para os robôs juntos num ATE
  com os números separados — ver 01). A vírgula **soma** linhas num robô só;
  o `+` **mantém** os robôs separados no mesmo ATE.
