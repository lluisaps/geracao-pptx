# Evidências do trimestre (slides 6, 7 e 8)

Os textos de **o que foi entregue no robô**, **o que fizemos para evitar
falhas** e **próximas evoluções** não são mais escritos de cabeça. O
`montar.py` chama o `evidencias.py`, que junta os registros do trimestre e
escreve esses blocos com **regra fixa**. O que não tem registro é dito como
tal — nunca inventado.

## As fontes (todas só leitura)

| Fonte | O que traz | Como |
|---|---|---|
| GLPI | chamados **do nó do robô** abertos no trimestre, com descrição e solução | GET `/Ticket/<id>` e `/Ticket/<id>/ITILSolution`, na mesma sessão do montar |
| git | commits do(s) repositório(s) do robô no trimestre, de **todas as branches** | repositórios pelo Oráculo (`oraculo_projeto_repositorio`, todos, não só o primeiro); commits **direto do GitHub** (GET pela conta logada no `gh`); sem GitHub, `git log --all` no clone local (pasta irmã com o nome do repo); sem os dois, "não deu para ler" |
| banco | causas de exceção e de falha mais frequentes; última execução quando o trimestre zerou | os números do próprio montar; `SELECT MAX(time_exec)` |

Grupos de chamado pela categoria: **Sustentação/Correção/Análise** =
correção; **Melhoria** = evolução; **Monitoramento** = acompanhamento de
rotina.

## As regras

**Slide 7 — o que foi entregue no robô**
- commit no trimestre → um item por commit (até 4), com a data — sai com
  `REVISAR` para reescrever em linguagem de diretoria (o fato não muda);
- chamado de Melhoria → título + solução, com `REVISAR`;
- nada disso → **"Sem alterações no robô no trimestre: a automação seguiu na
  versão em produção desde DD/MM/AAAA."**

**Slide 7 (direita) e faixa do slide 6 — o que fizemos para evitar falhas**
- chamados de correção → quantidade + soluções, com `REVISAR`;
- nenhum → **"Nenhum chamado de correção no trimestre."**;
- falhas de sistema externo registradas (status `EXTERNO`) → quantidade;
- chamados de monitoramento → "Acompanhamento de rotina pelo monitoramento
  (N chamados)".

**Slide 8 — próximas evoluções** (proposta, nunca promessa)
1. falha **do robô** ≥ 1% das execuções → "Corrigir a causa de «status»:
   N execuções (X%)" — é o primeiro item, sempre;
2. trimestre zerado → "Confirmar a situação do robô: sem execuções (última
   em DD/MM/AAAA)";
3. exceção de negócio ≥ 5% → "Reduzir «status»: N casos (X%), a avaliar com
   a equipe do cliente";
4. (pendências do vault: não existem mais, o Oráculo não tem);
5. nada disso → "Manter a operação estável e acompanhar o volume do próximo
   trimestre".

## O que o agente faz com isso

- **Mostra as evidências** junto com os textos (o montar imprime a seção
  "EVIDÊNCIAS DO TRIMESTRE") — a gestora vê de onde cada frase saiu.
- Reescreve só o que veio com `REVISAR` (assunto de commit, solução de
  chamado), **sem mudar o fato**.
- **Não pergunta** os textos dos slides 6 a 8. Se a gestora quiser
  acrescentar algo que não está em registro (uma reunião, uma entrega fora do
  GLPI), ela fala e o item entra — dito por ela.
- Oportunidade do segmento: o detalhe do bloco SEGMENTO (o `objetivo` limpo dos
  robôs de outros clientes); **não acrescente** o que o Oráculo não disser e
  compare com o cliente antes de sugerir ([05](05-oraculo.md)).

## Limites conhecidos

- O título do chamado no GLPI costuma repetir a categoria; a **solução** é
  onde está o que foi feito — e às vezes é curta ("Horas lançadas").
- **Branch mais atualizada** não é sempre a `main`: o trabalho do trimestre
  muitas vezes está em `develop` ou numa `feature/…` ainda não mesclada. Por
  isso lê todas as branches (um commit em várias conta uma vez; merge não
  conta) e o relatório diz qual é a mais atualizada — a do último commit.
  Branch parada desde antes do trimestre nem é lida.
- Os commits vêm do GitHub pela conta ativa no `gh` (`gh auth status`): ela
  precisa enxergar os repositórios dos robôs. Sem `gh` ou sem acesso, cai no
  clone local — que pode estar **desatualizado** (não faz fetch) — e a origem
  no relatório diz isso. Sem os dois, o texto fica com `REVISAR`.
- Repositório com mais de 60 branches: lê as 60 primeiras e avisa.
- O gráfico de chamados do slide 4 é do **cliente** (volume, `--tudo`); as
  evidências são do **nó do robô**. Os dois números podem diferir.
