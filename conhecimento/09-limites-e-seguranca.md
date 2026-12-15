# Limites e segurança

## Banco: somente leitura

- Só `SELECT`. Nunca `INSERT`, `UPDATE`, `DELETE`, `REPLACE`, `ALTER`,
  `CREATE`, `DROP`, `TRUNCATE`, `GRANT`, nem procedure que escreva.
- Mesmo que o usuário do `.env` permitisse, o agente não escreve.
- Consulta nova: sempre com filtro de período em `time_exec` e `GROUP BY` —
  nada de `SELECT *` em tabela de execução inteira.
- Tabela e coluna validadas antes de entrar no SQL (só `[A-Za-z0-9_]`).

## GLPI: somente leitura

- Só `GET` (mais `initSession`/`killSession`).
- Não abre, comenta, atribui, muda status nem fecha chamado.
- O Diário de Horas do portal é **mock**: não escreve no GLPI. Ligar a
  escrita (tarefa com tempo no chamado) é decisão explícita e muda esta
  regra no mesmo commit — ver [10](10-integracao-portal.md).

## Oráculo: somente leitura, sem contrato

- Tabelas `oraculo_*` no mesmo banco: valem as regras do banco acima.
- **Nunca** selecionar coluna `*_enc` (valores, status, vigência e
  vencimento do contrato, observações, cancelado). O ATE não mostra contrato,
  esta máquina não tem a chave, e ler por fora pula a auditoria do Oráculo.
- Escrita no Oráculo só pelo app dele. Projeto errado → avise a gestora.

## GitHub dos robôs: somente leitura

- Os commits dos slides 6–8 saem da API do GitHub **só por GET**
  (`gh api --method GET`): listar branches e commits. Nunca criar, mexer ou
  apagar branch, issue, PR ou arquivo nos repositórios dos robôs.
- A conta é a ativa no `gh` da máquina; o token nunca vai para arquivo,
  slide ou commit.

## Git: o que pode e o que não pode entrar

| Pode commitar | Nunca commitar |
|---|---|
| scripts, `template.pptx`, `conhecimento/`, `PROMPT.md`, `README.md`, `params.exemplo.json` (fictício) | `.env`, planilha `.xlsx`, `params.json`, `params-*.json`, `status-local.json`, `valor-local.json`, `ATE*.pptx`, `conferencia/` |

Antes de commitar, confira `git diff --cached` procurando nome de cliente,
código de robô real, nome de tabela, host, token. O `.gitignore` cobre os
arquivos; o olho cobre o conteúdo.

Commit/push só quando a gestora pedir. Nunca `--force`, nunca reescrever
histórico, nunca trocar de branch sem pedido.

## No chat do portal (bot de várias pessoas)

O agente do chat é mais restrito que o do terminal: não grava nada fora da
pasta da conversa (nem `status-local.json`, `valor-local.json` ou código), não lê `.env` nem `.git` e não usa git. Classificação aprovada no
chat vale só para aquele ATE. Detalhes e testes em
[10-integracao-portal.md](10-integracao-portal.md).

## Quando parar e perguntar

- clone novo sem `.env`/planilha → peça credenciais e planilha;
- cliente com vários robôs → liste e espere;
- status sem classificação → proponha e espere o ok;
- robô sem projeto no Oráculo → peça o escopo;
- tempo manual em branco → proponha a estimativa pelo Oráculo (ver 02) e
  espere o ok antes de gravar;
- mês zerado → mostre como alerta antes de gerar;
- pull que não é fast-forward → mostre o `git status`.

## O que o agente não faz

- inventar número (tempo padrão, custo médio de mercado, reprocessamentos);
- copiar texto de ATE de outro cliente ou do trimestre passado sem reabrir a
  fonte;
- pôr logo de cliente na capa;
- mandar o .pptx para fora (e-mail, Teams) — entrega o arquivo à gestora.
