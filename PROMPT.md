# Como pedir um ATE

Este arquivo tem o texto pronto para pedir um ATE a uma IA com acesso à
máquina, e a explicação de onde sai cada pedaço do slide.

O ATE mostra **valor de negócio**, não só operação. São até nove slides
(o modelo oficial comporta onze); os marcados com * só entram quando há dado:

1. Capa
2. **Resumo Executivo — Valor Gerado**: escopo em uma faixa, quatro cartões
   (itens processados, horas poupadas, economia estimada, disponibilidade) e
   a lista do que foi entregue no trimestre
3. \* **Horas e Valor Financeiro**: a conta aberta — itens × tempo manual,
   dias úteis, horas × custo/hora, disponibilidade mês a mês. Só com tempo
   manual informado
4. **Indicadores de Operação**: execuções e SLA lado a lado, mais os cartões
   de assertividade, SLA e disponibilidade
5. \* **Volume Processado**: tabela mês a mês do que o robô entregou
6. \* **O que fizemos para evitar falhas**: três números (falhas de API
   detectadas, casos fora da regra, chamados no SLA) e uma faixa de contexto
7. **Melhorias Entregues no Período**: o que foi entregue no robô e o que se
   fez para evitar falhas
8. **Próximas Evoluções e Oportunidades**: o que vem para o robô e automações
   que outros clientes do mesmo segmento já usam
9. Encerramento

O agente que roda isto lê o [CLAUDE.md](CLAUDE.md) e a base em
[conhecimento/](conhecimento/README.md) — as regras abaixo estão lá também,
com o porquê.

Copie o bloco abaixo e troque **só o cabeçalho**. Os textos dos slides 6, 7 e
8 agora saem das evidências do trimestre (GLPI, git, Oráculo e banco — ver
[conhecimento/11](conhecimento/11-evidencias-do-trimestre.md)); escreva nos
blocos de slide abaixo só o que **não** está em registro e você quer que entre. Todo o
resto é fixo — é o que impede o assistente de reinventar o processo a cada mês.

O **escopo você não escreve**: ele sai do **Oráculo** — o catálogo de robôs
que mora no mesmo banco MySQL que o gerador já lê —, e quem vai buscar é o
`montar.py` (via `oraculo.py`, somente leitura).

**Nenhum dado de cliente entra neste arquivo.** Os exemplos são todos
genéricos de propósito — nome de cliente, código de robô, nome de tabela,
volume, tempo manual e custo/hora ficam na planilha, no banco e nos
arquivos `-local.json`, que são locais.

---

```
Oi! Preciso do ATE deste cliente:

════════════════════════════════════════════════════════════════════
CABEÇALHO — é só isto que muda de um mês para o outro
════════════════════════════════════════════════════════════════════

Cliente:      <nome como está na planilha>
Trimestre:    <AAAA-MM> a <AAAA-MM>
Competência:  <Mmm/AA>   (opcional — sem isto, o último mês do trimestre)
Robô:                    (opcional — só se o cliente tiver mais de um;
                          sem isto me mostra as opções e eu escolho)
Tempo manual: <minutos por item>   (opcional — informado pelo cliente)
Custo/hora:   <R$ por hora>        (opcional — informado pelo cliente)

Os três meses dos comandos são os do cabeçalho, nunca os do exemplo. Se
algo no meu texto contradisser o cabeçalho, o CABEÇALHO VENCE — aplica e
me diz qual foi a divergência.


════════════════════════════════════════════════════════════════════
AMBIENTE — nada aqui é pergunta
════════════════════════════════════════════════════════════════════

NÃO te passo caminho de nada: nem do projeto, nem da planilha. Mudam de
máquina para máquina e os scripts acham sozinhos.

O Oráculo é fonte OBRIGATÓRIA do escopo e do segmento deste ATE, não é
atalho nem conveniência: o escopo e as automações do segmento só existem
lá. Ele mora no mesmo banco MySQL do .env (tabelas oraculo_*), e quem lê
é o oraculo.py, SOMENTE LEITURA. Consultar o Oráculo é passo do processo
— se esse passo não aconteceu, o ATE não está pronto, por mais completo
que ele pareça.

Dado de contrato do Oráculo NUNCA é lido: as colunas terminadas em _enc
(valor de setup, mensalidade, status/vigência/vencimento, obs, cancelado)
não entram em SELECT nenhum. O ATE não mostra valor de contrato, esta
máquina não tem a chave para abrir essas colunas, e ler por fora do app
pularia a auditoria de leitura sensível do Oráculo.

Acha a pasta que tem montar.py e gerar.py e trabalha nela. Antes de rodar
qualquer coisa, ATUALIZA o repositório — máquina com código velho quebra na
execução:

    git fetch
    git status -sb

Se o `status -sb` disser que o branch está atrás do remoto (`behind`), roda:

    git pull --ff-only

Não troca de branch e não commita nada. Se o pull não for fast-forward, ou se
algum arquivo modificado atrapalhar, PARA e me mostra o `git status` — não faz
merge, não faz rebase, não descarta alteração minha. Me diz em uma linha se
atualizou (e o que mudou) ou se já estava em dia.

Não achou a pasta em lugar nenhum? Clona:

    git clone https://github.com/lluisaps/geracao-pptx.git

Clone novo NÃO traz o .env, a planilha, o status-local.json nem o
valor-local.json — são locais e ficam fora do repositório de propósito.
Nesse caso: copia o .env.exemplo para .env e me pede as credenciais, e me
pede a planilha para pôr na raiz. Para e avisa; não inventa dado nem tenta
descobrir tabela pelo banco.

A capa não tem logo de cliente. Não pergunta por logo, não procura, não
espera anexo — o template já traz só o logo da Yank.


════════════════════════════════════════════════════════════════════
O COMANDO
════════════════════════════════════════════════════════════════════

    python montar.py "<cliente>" <1º mês AAAA-MM> <3º mês AAAA-MM>

Isso sozinho acha a planilha, resolve a tabela do robô, acha o projeto do
robô no Oráculo (escopo, repositório e segmento), consulta o banco e o
GLPI, procura as automações do segmento no Oráculo e escreve o
params.json.

Se a OBS da planilha não trouxer o código do robô, ele sai do Oráculo:
o projeto do mesmo cliente cuja tabela_banco é a mesma tabela ou o mesmo
prefixo (yank_000123 casa com yank_000123_filtros).

Se o cliente tiver mais de um robô, ele lista e para. Me mostra a lista e
espera eu escolher — não chuta. Depois roda de novo com --robo <código>, ou
--robo <número da linha> quando o mesmo código aparecer em mais de uma linha.
Se eu disser que são os fluxos do mesmo robô, junta as linhas com
--robo <linha>,<linha>. Se eu pedir os robôs JUNTOS, roda com --robo todos
(ou --robo ABC01+ABC02): um ATE só, com cada número separado por robô e o
total do cliente — nunca um número somado sem a parte de cada robô.

Se ele falhar em algum ponto, me diz onde falhou antes de contornar. O
contorno é rodar na mão e montar o params.json você:

    python execucoes.py <tabela> <1º mês> <3º mês>
    python glpi_sla.py "<cliente>" <1º mês> <3º mês> --tudo --robo <código>

O --tudo não é opcional. Sem ele o glpi_sla.py devolve o indicador
canônico do Dashboard Sustain, que descarta a árvore Monitoramento, os
tickets "[Projeto] -" e a entidade interna. Está certo para o indicador e
errado para o ATE: o gráfico mostra o total de chamados, que é volume, e
volume não se filtra. Já saiu ATE com mês zerado havendo chamado no GLPI.


════════════════════════════════════════════════════════════════════
VALOR GERADO — de onde sai cada cartão do slide 2
════════════════════════════════════════════════════════════════════

ITENS PROCESSADOS
    Total de execuções do trimestre, do banco. Automático.

HORAS POUPADAS = itens entregues × tempo manual por item
ECONOMIA       = horas poupadas × custo/hora
    "Itens entregues" são os status de SUCESSO (não as exceções de
    negócio). O tempo manual e o custo/hora do CLIENTE vêm do cabeçalho
    acima e moram no valor-local.json, por robô. NUNCA inventa um tempo
    padrão nem copia o de outro robô.

    Sem tempo manual do cliente: me PROPÕE os minutos por item a partir
    do que o Oráculo diz que o robô faz (objetivo, sistemas, features) e
    me mostra a conta:
        itens entregues × min ÷ 60 = horas
        horas ÷ 8                  = dias úteis
        horas × custo/hora         = economia
    Só depois que eu aprovar, grava no valor-local.json:
        "<CÓDIGO>": {"minutos_por_item": N,
                     "estimado": ["minutos_por_item"],
                     "origem_estimativa": "estimados pela equipe Yank a
                                           partir do escopo do robô"}
    O slide marca como estimativa. Sem custo/hora do cliente, entra a
    referência base (_referencia do valor-local.json), também marcada
    como estimativa. Número dado pelo cliente sempre substitui a
    estimativa.

DISPONIBILIDADE
    Estimada pelo GLPI: tempo dos chamados de SUSTENTAÇÃO (Correção,
    Análise) do robô e do ambiente do cliente, sobre as horas corridas do
    trimestre. Os chamados de Monitoramento NÃO contam — são checagem de
    rotina e quase todos fecham em minutos. O percentual é arredondado
    para baixo (99,99 sai 99,9%). Se houver número melhor (healthcheck),
    eu passo e ele entra no lugar, com a fonte escrita no cartão.

O QUE FOI ENTREGUE
    Um item por status de sucesso, com a quantidade. A frase de negócio de
    cada status mora no valor-local.json ("DOCUMENTO INSERIDO COM SUCESSO"
    vira "documentos inseridos no <sistema>"). Robô sem frases no arquivo
    sai com o texto cru do status e REVISAR: me propõe as frases, a partir
    do status e do projeto do robô no Oráculo, e grava no valor-local.json
    depois que eu aprovar. Não pode entrar na frase o que o status não diz.


════════════════════════════════════════════════════════════════════
O QUE ME MOSTRAR ANTES DE GERAR
════════════════════════════════════════════════════════════════════

Tudo isto de uma vez, que é o que eu confiro:

  - qual linha da planilha e qual(is) tabela(s) o script usou;
  - a quebra por status das execuções, e a tabela da quebra se houver
    (o total da quebra tem que bater com o total dos status);
  - os chamados do GLPI mês a mês e a linha de exclusões — número alto
    ali significa que o ATE e o dashboard vão contar histórias
    diferentes desse cliente, e eu quero saber antes da reunião;
  - a entidade do GLPI que o script usou (o nome da planilha não é o
    nome do GLPI) e os chamados que entraram na disponibilidade;
  - os quatro cartões do slide 2 e a lista de entregas;
  - o escopo, citando a origem ("Oráculo, projeto <nome> (id N), campo
    objetivo") — se não vier a origem, eu assumo que o texto foi escrito
    de cabeça e devolvo o ATE;
  - os minutos por item propostos e a conta, quando o cliente não deu
    tempo manual;
  - as automações do segmento que o script achou no Oráculo.

Mês zerado em qualquer um dos dois gráficos é ALERTA, não resultado:
confere na fonte antes de me entregar.


════════════════════════════════════════════════════════════════════
O ESCOPO SAI DO ORÁCULO — SEMPRE
════════════════════════════════════════════════════════════════════

O `escopo` do params.json vem do campo `objetivo` do PROJETO DO ROBÔ no
Oráculo (tabela oraculo_projeto). De lugar nenhum além disso. Quem acha
é o montar.py.

Não vale:

  - escrever de cabeça a partir do nome do cliente ou do código do robô;
  - deduzir o objetivo pelo que a tabela do banco parece fazer;
  - copiar de um params.json ou de um .pptx de outro ATE;
  - aproveitar o texto do ATE do trimestre passado sem consultar o
    Oráculo.

Condensar PODE — a faixa do slide 2 pede: régua de ~200 caracteres, no
máximo duas linhas no PNG do --conferir. Fica a ação principal + o que ela
processa + o sistema onde acontece; sai enumeração de etapas, volumetria,
horário e parâmetro técnico. RESUMIR, não truncar. Entrar fato que não
está no objetivo, NÃO. Me mostra o original e o resumido lado a lado,
citando "Oráculo, projeto <nome> (id N), campo objetivo".

Nome de cliente sai do texto do slide — inclusive "cliente final: X". O
ATE é genérico e não carrega o nome do cliente.

Não achou o projeto no Oráculo? PARA e me pede o texto.

Do Oráculo sai só o escopo, o código do robô, o repositório e o
segmento — nada de valor de contrato, mensalidade, ROI ou contato (as
colunas _enc nunca são lidas).


════════════════════════════════════════════════════════════════════
AUTOMAÇÕES DO SEGMENTO (slide 8, coluna da direita)
════════════════════════════════════════════════════════════════════

O script lê do Oráculo os itens FEATURE dos projetos de OUTROS clientes
que têm em comum com este robô algum valor de SEG_PROJETO, tira as
features que este cliente já tem e conta em quantos clientes cada uma
roda. A coluna `industria` não é usada — às vezes ela traz nome de
cliente.

O script também traz, para cada assunto, o que os robôs desses clientes
fazem (o objetivo deles, já sem nome, código ou volume), os sistemas que
usam, quais deles este cliente já usa e os robôs deste cliente que já
mexem nesses sistemas. Compare ANTES de sugerir. Cada item (até 4) diz:
o quê exatamente (documento, operação, sistema de mercado), como muda o
fluxo do cliente, em quantos clientes do segmento já roda e para quem
serve. Ex.: "Certificado Sanitário Internacional (MAPA): o robô emite a
DCPOA e o certificado no SigSif a partir da nota fiscal; a equipe só
confere. Em operação em 6 clientes do segmento, para quem exporta produto
de origem animal."

NUNCA entra nome de outro cliente no slide — nem no texto, nem como
exemplo, nem dentro de nome de sistema. O ATE vai para fora. Nada além do
que o objetivo diz. Tira o que não se encaixa neste cliente e me diz o que
tirou e por quê.


════════════════════════════════════════════════════════════════════
SLIDE 5 — volume processado (opcional)
════════════════════════════════════════════════════════════════════

A tabela sai do banco sozinha. Volumetria que não é status do banco
entra só se eu escrever aqui, com o número:
  - <ex.: 350 GB de áudios tratados no trimestre>


════════════════════════════════════════════════════════════════════
SLIDE 6 — o que fizemos para evitar falhas
════════════════════════════════════════════════════════════════════

Os três números saem do banco e do GLPI. A faixa de baixo é minha:
  <o que a equipe fez no trimestre para evitar falhas>

Não escreve "reprocessamentos automáticos" com número — o banco não
guarda retentativa.


════════════════════════════════════════════════════════════════════
SLIDE 7 — melhorias entregues no período
════════════════════════════════════════════════════════════════════

O que foi entregue no robô
  - <ajuste, evolução, nova regra no trimestre>

O que fizemos para evitar falhas
  - <prevenção, monitoramento, reprocessamento, correção de causa>

(O script conta os chamados de Melhoria e de Sustentação do robô no
trimestre, como pista — os títulos do GLPI não dizem o que foi feito.)


════════════════════════════════════════════════════════════════════
SLIDE 8 — próximas evoluções (coluna da esquerda)
════════════════════════════════════════════════════════════════════

<tópico>
  - <o que vem pela frente neste robô>


Os números dos tópicos saem automáticos — não escreve 1., 2., 3.
Use **assim** para destacar: azul no escopo, negrito nas entregas e nos
slides 7 e 8.


════════════════════════════════════════════════════════════════════
GERAR E CONFERIR
════════════════════════════════════════════════════════════════════

    python gerar.py params.json ATE-<cliente>-<competência>.pptx --conferir

  - Os meses dos dois gráficos são os três do cabeçalho?
  - Quais números saíram nos cartões dos slides 2, 3 e 4?
  - Quantos slides saíram e quais opcionais ficaram de fora?
  - Sobrou algum REVISAR no params.json?
  - Algum texto estourou a caixa no PNG do --conferir?

Me devolve o .pptx.
```

---

## De onde sai cada coisa

| Slide | Conteúdo | Origem |
|---|---|---|
| 1 | competência | cabeçalho do pedido |
| 2 | escopo | **Oráculo** (obrigatório): campo `objetivo` do projeto do robô, condensado e sem nome de cliente |
| 2 | itens processados | banco, via `execucoes.py` |
| 2 | horas e economia | status de sucesso do banco × tempo manual e custo/hora do **cliente** (`valor-local.json`); sem eles, minutos estimados a partir do Oráculo (com aprovação) e a referência base, marcados como estimativa |
| 2 | disponibilidade | GLPI: chamados de Sustentação do robô (`glpi_sla.py --robo`) |
| 2 | o que foi entregue | status de sucesso do banco + frases do `valor-local.json` |
| 3 | horas, dias úteis, economia | mesmos números do slide 2, abertos |
| 4 | execuções e assertividade | banco, via `execucoes.py` e `status.py` |
| 4 | chamados e SLA | GLPI, via `glpi_sla.py --tudo` |
| 5 | volume mês a mês | banco (status por mês) + volumetria extra da mensagem |
| 6 | falhas detectadas, casos barrados, SLA | banco + GLPI; a faixa é da mensagem |
| 7 | melhorias entregues | você, na mensagem |
| 8 | próximas evoluções | você, na mensagem |
| 8 | oportunidades no segmento | Oráculo: features de outros clientes com o mesmo `SEG_PROJETO`, sem nome de cliente |

Os slides 6 a 8 continuam na mensagem porque são **do trimestre**: o que
melhorou, o que se evitou, o que vem. O Oráculo é o que foi vendido, e isso
não muda de um ATE para o outro. Os commits desses slides saem dos
repositórios do robô cadastrados no Oráculo (`oraculo_projeto_repositorio`),
lidos direto do GitHub em todas as branches — a mais atualizada nem sempre
é a main — e, sem GitHub, do clone local.

## As fontes locais

Nenhuma delas está no repositório, e é de propósito.

| Fonte | Onde | Para quê |
|---|---|---|
| `.env` | raiz do projeto | credenciais do banco e do GLPI |
| planilha `.xlsx` | raiz do projeto | tabela do robô no banco e a quebra do gráfico |
| `status-local.json` | raiz do projeto | classificação de cada status (sucesso / exceção / falha) |
| `valor-local.json` | raiz do projeto | tempo manual (do cliente ou estimado e aprovado), custo/hora, referência base e frases de entrega, por robô |
| Oráculo | mesmo banco MySQL do `.env` | escopo, código e repositório do robô, segmento — **fonte obrigatória, sem alternativa**; somente leitura, nunca as colunas `_enc` |
| GLPI | rede | chamados, SLA e disponibilidade do trimestre |

O `.env` é por máquina — copie o `.env.exemplo` e preencha. Os acessos são
**somente leitura**: nenhum script escreve no banco (Oráculo incluído) nem
no GLPI.

**Nenhum caminho é fixo no código.** O projeto é onde o `montar.py` está; a
planilha é a `.xlsx` que estiver junto dele. As colunas da planilha
são achadas pelo cabeçalho, não pela posição, e a carteira pode ter qualquer
tamanho — cada gerente tem a sua.

## A capa não tem logo de cliente

O `template.pptx` segue o modelo oficial da Yank: a capa traz só o logo da
Yank, fixo. O gerador não lê logo de lugar nenhum e o `params.json` não tem
campo de logo — não há o que perguntar, procurar ou anexar.

## Sobre o `--conferir`

Não exige nada especial: usa PowerPoint se houver (Windows) ou LibreOffice se
houver (qualquer sistema). Se não houver nenhum dos dois, o gerador avisa e
segue — o `.pptx` sai igual, só sem a conferência visual automática.
