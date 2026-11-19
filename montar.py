# -*- coding: utf-8 -*-
"""Monta o params.json a partir da planilha, do Oráculo e dos dois scripts.

    python montar.py "<cliente>" <AAAA-MM inicial> <AAAA-MM final> [opções]
    python montar.py "<cliente>" 2026-04 2026-06
    python montar.py "<cliente>" 2026-04 2026-06 --robo <código>

    --robo <código|texto>   escolhe o robô quando o cliente tem mais de um;
                            sem isto o script lista as opções e para
    --robo 24,25            junta as linhas 24 e 25 num ATE só (o mesmo robô
                            em dois fluxos, por exemplo)
    --competencia <Mmm/AA>  padrão: o último mês do trimestre
    --planilha <caminho>    padrão: a única .xlsx ao lado deste script
    --saida <arquivo>       padrão: params.json, ao lado deste script
    --sem-banco             não consulta execuções nem GLPI; monta só o que
                            sai da planilha e do Oráculo (útil para conferir
                            os textos antes de gastar consulta)

Nenhum caminho é presumido. O projeto é onde este arquivo está; a planilha é
a .xlsx que estiver junto dele; o Oráculo está no mesmo banco do .env. Nada
disso muda o código de uma máquina para outra.

O que o script resolve sozinho:

    planilha  ->  tabela(s) do robô, se as linhas somam, se há quebra
    Oráculo   ->  escopo do robô (faixa do slide 2), código pela tabela,
                  contexto da mão de obra e repositório (oraculo.py)
    banco     ->  grafico_execucoes, assertividade e as entregas do
                  trimestre (status de sucesso), via execucoes.py
    GLPI      ->  grafico_sla, via glpi_sla.py --tudo, e a disponibilidade
                  estimada pelos chamados de Sustentação do robô
    Oráculo   ->  automações do mesmo segmento em OUTROS clientes, sem nome
                  de cliente (oportunidades no segmento)
    valor-local.json -> tempo manual por item, custo/hora e a frase de cada
                  status de entrega, por robô (fora do git: é dado de cliente)

O que ele NÃO resolve, e marca com REVISAR no params.json:

    escopo              o corte para ~200 caracteres é resumo, não
                        truncagem; quem condensa é gente
    valor_gerado        sem o valor-local.json do robô, as entregas saem com
                        o texto cru do status e horas/economia ficam "a
                        confirmar" no slide
    melhorias           são do trimestre: o script só conta os chamados de
                        Melhoria e de Sustentação do robô, como pista
    proximas_evolucoes  a coluna da esquerda é do robô e não sai de fonte; a
                        da direita sai do Oráculo e precisa virar oportunidade

Nada de valor de contrato, mensalidade, ROI ou contato: as colunas *_enc do
Oráculo nunca são lidas (ver oraculo.py).
"""
import io
import json
import os
import re
import sys
import unicodedata
from collections import OrderedDict

# O console do Windows é cp1252 e os textos têm seta, travessão e ↔: sem
# isto um print do texto original derruba o script no meio do relatório.
try:
    sys.stdout.reconfigure(errors="replace")
except AttributeError:                                 # Python < 3.7
    pass

RAIZ = os.path.dirname(os.path.abspath(__file__))

ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
         "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

REVISAR = "REVISAR: "

MESES_NOME = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
              "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]

# Código de robô: duas a quatro letras e dois ou três dígitos. Não fixa o "R"
# inicial nem o tamanho porque cada gerente numera a carteira do seu jeito.
CODIGO_ROBO = re.compile(r"\b([A-Z]{2,4}\d{2,3})\b")

# Sinônimos de "essas linhas viram um robô só" e de "quebra o gráfico por uma
# coluna". Cada gerente escreve a OBS com as próprias palavras; acrescente
# aqui em vez de mexer na lógica.
SOMAR = ("pode somar", "podem somar", "somar", "soma", "somatorio",
         "juntar", "junta", "agrupar", "agrupado", "mesmo robo")
QUEBRAR = ("separar", "separado", "quebrar", "quebra", "dividir", "abrir",
           "agrupar por", "detalhar")
NAO_E_COLUNA = ("coluna", "colunas", "cada", "aqui", "essa", "esse", "por",
                "pela", "pelo", "as", "os", "a", "o", "em", "no", "na")


# ------------------------------------------------------------------- comuns
def normalizar(texto):
    """Sem acento, sem caixa, sem pontuação — para casar nomes que divergem.

    A planilha e o Oráculo grafam a mesma razão social de formas diferentes: um
    escreve "&" onde o outro escreve "e", e um acentua onde o outro não acentua.
    Por isso o "&" vira " e " antes de qualquer comparação.
    """
    texto = (texto or "").replace("&", " e ")
    texto = unicodedata.normalize("NFKD", texto)
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", texto.lower()).strip()


def mesmo_codigo(a, b):
    """O mesmo robô aparece com as letras do código embaralhadas entre a
    planilha e o Oráculo. Casa pelo número e pelo conjunto de letras."""
    a, b = (a or "").upper(), (b or "").upper()
    if not a or not b:
        return False
    if a == b:
        return True
    ma, mb = re.match(r"^([A-Z]+)(\d+)$", a), re.match(r"^([A-Z]+)(\d+)$", b)
    if not ma or not mb:
        return False
    return (ma.group(2) == mb.group(2)
            and sorted(ma.group(1)) == sorted(mb.group(1)))


def rotulo_meses(ini, fim):
    """'Abr/26, Mai/26, Jun/26' a partir de 2026-04 e 2026-06."""
    ai, mi = [int(x) for x in ini.split("-")]
    af, mf = [int(x) for x in fim.split("-")]
    saida, a, m = [], ai, mi
    while (a, m) <= (af, mf):
        saida.append("%s/%02d" % (ABREV[m - 1], a % 100))
        a, m = (a + 1, 1) if m == 12 else (a, m + 1)
    return saida


# ---------------------------------------------------------------- planilha
# O que a planilha precisa ter: uma coluna com o cliente e outra com a tabela
# dele no banco. Nome, posição, aba e quantidade de linhas mudam sem aviso —
# por isso as colunas são achadas pelo cabeçalho, não por índice.
CABECALHOS = {
    "cliente": ("cliente", "empresa", "conta"),
    "tabela": ("tabela", "banco", "base", "schema", "db"),
    "obs": ("obs", "observacao", "observacoes", "nota", "notas", "comentario"),
}


def _mapear_colunas(linha):
    """{papel: índice} a partir de uma linha candidata a cabeçalho.

    Só vale como cabeçalho se tiver as duas colunas obrigatórias; a de OBS é
    opcional, porque planilha sem ela apenas significa nenhum robô com quebra
    nem "pode somar".
    """
    achado = {}
    for i, celula in enumerate(linha):
        nome = normalizar("" if celula is None else str(celula))
        if not nome:
            continue
        for papel, apelidos in CABECALHOS.items():
            if papel in achado:
                continue
            if any(nome == a or nome.startswith(a) for a in apelidos):
                achado[papel] = i
    return achado if "cliente" in achado and "tabela" in achado else None


def ler_planilha(caminho):
    """Linhas cruas da planilha, já com o cliente propagado para baixo.

    Linha com a coluna Cliente em branco pertence ao cliente da última linha
    preenchida acima — é assim que a planilha representa cliente com vários
    robôs.
    """
    try:
        import openpyxl
    except ImportError:
        sys.exit("falta o openpyxl. Instale com:\n\n"
                 "    python -m pip install openpyxl\n")
    if not os.path.exists(caminho):
        sys.exit("erro: não achei %s.\n"
                 "      A planilha fica na raiz do projeto e não vem no "
                 "clone (está no .gitignore)." % caminho)

    wb = openpyxl.load_workbook(caminho, data_only=True)
    for ws in wb.worksheets:
        colunas, cabecalho = None, 0
        for n, row in enumerate(ws.iter_rows(values_only=True), 1):
            colunas = _mapear_colunas(row)
            if colunas:
                cabecalho = n
                break
            if n > 20:          # cabeçalho não aparece depois disso: outra aba
                break
        if not colunas:
            continue

        def celula(row, papel):
            i = colunas.get(papel)
            if i is None or i >= len(row) or row[i] is None:
                return ""
            return str(row[i]).strip()

        linhas, atual = [], ""
        for n, row in enumerate(ws.iter_rows(values_only=True), 1):
            if n <= cabecalho:
                continue
            cliente, tabela = celula(row, "cliente"), celula(row, "tabela")
            if not tabela:
                continue
            if cliente:
                atual = cliente
            linhas.append({"linha": n, "cliente": atual, "tabela": tabela,
                           "obs": celula(row, "obs"), "aba": ws.title})
        if linhas:
            return linhas

    sys.exit("não achei em %s nenhuma aba com uma coluna de cliente e uma de\n"
             "      tabela. Procurei cabeçalho começando por: %s.\n"
             "      Renomeie o cabeçalho ou acrescente o apelido em "
             "CABECALHOS, no topo deste arquivo."
             % (os.path.basename(caminho),
                "; ".join("%s = %s" % (p, "/".join(a))
                          for p, a in CABECALHOS.items())))


def quebra_da_obs(obs):
    """A OBS pede quebra do gráfico? Devolve o apelido da coluna, ou "".

    Aceita "separar pela coluna Portal", "quebrar por etapa", "dividir por
    marketplace" e afins. O apelido devolvido é só uma pista: já houve OBS
    dizendo "coluna Portal" com os valores guardados em outra coluna, com
    outro nome, então quem procura a coluna de verdade é o execucoes.py.
    """
    n = normalizar(obs)
    if not any(v in n for v in QUEBRAR):
        return ""
    m = re.search(r"coluna\s+([a-z0-9_]+)", n)
    if m and m.group(1) not in NAO_E_COLUNA:
        return m.group(1)
    # Sem a palavra "coluna": pega o primeiro termo depois de "por"/"pela".
    for m in re.finditer(r"\bp(?:or|ela|elo)\s+([a-z0-9_]+)", n):
        if m.group(1) not in NAO_E_COLUNA:
            return m.group(1)
    return ""


def pode_somar(obs):
    """A OBS autoriza somar as linhas em branco abaixo num robô só?"""
    n = normalizar(obs)
    return any(re.search(r"\b%s\b" % re.escape(t), n) for t in SOMAR)


def agrupar_robos(linhas):
    """Agrupa as linhas de um cliente em robôs.

    Uma OBS preenchida abre um robô novo; as linhas de OBS vazia logo abaixo
    pertencem a ele. Isso só é legítimo quando a OBS diz "pode somar" — se
    vier linha em branco sem essa autorização, o script avisa em vez de somar
    calado, porque um ATE é de UM robô só.
    """
    robos = []
    for l in linhas:
        if l["obs"] or not robos:
            codigo = CODIGO_ROBO.search(l["obs"].upper())
            descricao = CODIGO_ROBO.sub("", l["obs"].upper()) if codigo else l["obs"]
            if codigo:                    # devolve a caixa original do resto
                descricao = re.sub(re.escape(codigo.group(1)), "", l["obs"],
                                   flags=re.I)
            for termo in SOMAR:
                descricao = re.sub(r"(?i)\b%s\b" % re.escape(termo), "",
                                   descricao)
            descricao = re.sub(r"\s{2,}", " ", descricao).strip(" -–—·|,.")
            robos.append({
                "codigo": codigo.group(1) if codigo else "",
                "descricao": descricao,
                "obs": l["obs"],
                "somavel": pode_somar(l["obs"]),
                "quebra": quebra_da_obs(l["obs"]),
                "tabelas": [l["tabela"]],
                "linhas": [l["linha"]],
            })
        else:
            robos[-1]["tabelas"].append(l["tabela"])
            robos[-1]["linhas"].append(l["linha"])
    return robos


def resolver_robos(caminho, cliente):
    """Todos os robôs do cliente pedido, na ordem da planilha."""
    linhas = ler_planilha(caminho)
    alvo = normalizar(cliente)
    clientes = OrderedDict()
    for l in linhas:
        clientes.setdefault(normalizar(l["cliente"]), []).append(l)

    # Pelo chat do portal (ATE_PASTA_ESCRITA definida) a carteira NÃO sai:
    # nada de listar clientes em erro, e busca por pedaço do nome só com 3+
    # letras — senão dava para garimpar os clientes letra por letra.
    no_chat = bool(os.environ.get("ATE_PASTA_ESCRITA"))
    achados = [k for k in clientes if k == alvo]
    if not achados and (len(alvo) >= 3 or not no_chat):
        achados = [k for k in clientes if alvo in k or k in alvo]
    if not achados:
        if no_chat:
            sys.exit("o cliente %r não está na planilha. Confira o nome "
                     "(como está na planilha de robôs)." % cliente)
        sys.exit("o cliente %r não está na planilha. Clientes disponíveis:\n  %s"
                 % (cliente, "\n  ".join(sorted(
                     {l["cliente"] for l in linhas}))))
    if len(achados) > 1:
        if no_chat:
            sys.exit("o nome %r casa com %d clientes da planilha. Escreva o "
                     "nome completo." % (cliente, len(achados)))
        sys.exit("o nome %r casa com mais de um cliente da planilha: %s.\n"
                 "      Seja mais específica." % (cliente, ", ".join(achados)))

    proprias = clientes[achados[0]]
    return proprias[0]["cliente"], agrupar_robos(proprias)


def etiqueta_do_robo(robo):
    """Como o robô é chamado no --robo. O número da linha é o desempate que
    sempre existe: código repete (o mesmo código em duas linhas) e OBS de
    quebra não tem código nenhum."""
    if robo["codigo"]:
        return robo["codigo"]
    return str(robo["linhas"][0])


def listar_robos(robos, motivo):
    print("%s Escolha com --robo:\n" % motivo)
    for r in robos:
        print("  --robo %-8s  linha%s %-8s  %s%s"
              % (etiqueta_do_robo(r),
                 "s" if len(r["linhas"]) > 1 else " ",
                 ",".join(str(n) for n in r["linhas"]),
                 ", ".join(r["tabelas"]),
                 "  [quebra por %s]" % r["quebra"] if r["quebra"] else ""))
        detalhe = r["descricao"] or (r["obs"] if not r["codigo"] else "")
        if detalhe:
            print("  %-17s %s" % ("", limpar(detalhe)[:90]))
    print("\n  o número é a linha da planilha — use quando o código repetir")
    sys.exit(2)


def escolher_robo(robos, pedido):
    """Um ATE é de um robô só: na dúvida o script para em vez de chutar.

    Aceita o código, o número da linha, ou código + descrição ("<código> <parte
    da descrição>") para quando o mesmo código aparece em mais de uma linha.
    """
    if pedido and "," in pedido:
        # Juntar linhas é decisão de quem pede ("os dois fluxos do ABC01"),
        # nunca do script: só acontece com a lista explícita.
        partes = [escolher_robo(robos, p) for p in pedido.split(",") if p.strip()]
        junto = dict(partes[0])
        junto["tabelas"] = [t for r in partes for t in r["tabelas"]]
        junto["linhas"] = [n for r in partes for n in r["linhas"]]
        junto["descricao"] = " + ".join(r["descricao"] for r in partes if r["descricao"])
        junto["somavel"] = True
        quebras = {r["quebra"] for r in partes}
        junto["quebra"] = partes[0]["quebra"] if len(quebras) == 1 else None
        codigos = {r["codigo"] for r in partes}
        if len(codigos) > 1:
            print("ATENÇÃO: juntando robôs de códigos diferentes (%s); a "
                  "disponibilidade e o valor usam só o %s."
                  % (", ".join(sorted(codigos)), partes[0]["codigo"]))
        return junto

    if not pedido:
        if len(robos) == 1:
            return robos[0]
        return listar_robos(robos, "esse cliente tem %d robôs na planilha."
                            % len(robos))

    if pedido.strip().isdigit():
        linha = int(pedido.strip())
        achados = [r for r in robos if linha in r["linhas"]]
        if not achados:
            sys.exit("a linha %d não é de nenhum robô desse cliente." % linha)
        return achados[0]

    alvo = normalizar(pedido)
    achados = [r for r in robos
               if mesmo_codigo(r["codigo"], pedido)
               or (r["codigo"] and normalizar(r["codigo"]) == alvo)]
    if not achados:
        achados = [r for r in robos if alvo and alvo in normalizar(r["obs"])]
    if not achados:
        sys.exit("não achei o robô %r nas linhas desse cliente." % pedido)
    if len(achados) > 1:
        # Mesmo código em mais de uma linha: só quem pediu sabe qual é.
        refinados = [r for r in achados
                     if alvo != normalizar(r["codigo"])
                     and alvo in normalizar(r["obs"])]
        if len(refinados) == 1:
            return refinados[0]
        return listar_robos(achados, "%r casa com %d linhas desse cliente."
                            % (pedido, len(achados)))
    return achados[0]


# ----------------------------------------------------------------- arquivos
def achar_planilha(indicada=None):
    """A planilha de clientes e tabelas. Não tem nome fixo: o que vale é ser
    a única .xlsx ao lado do script (ou na pasta de onde ele foi chamado)."""
    if indicada:
        if not os.path.exists(indicada):
            sys.exit("erro: não achei a planilha %r." % indicada)
        return indicada
    for pasta in (RAIZ, os.getcwd()):
        achadas = sorted(
            os.path.join(pasta, n) for n in os.listdir(pasta)
            if n.lower().endswith((".xlsx", ".xlsm")) and not n.startswith("~$"))
        if len(achadas) == 1:
            return achadas[0]
        if len(achadas) > 1:
            sys.exit("há %d planilhas em %s. Diga qual com --planilha:\n  %s"
                     % (len(achadas), pasta,
                        "\n  ".join(os.path.basename(a) for a in achadas)))
    sys.exit("não achei nenhuma planilha (.xlsx) ao lado do %s nem em %s.\n"
             "      Ponha a planilha de clientes e tabelas numa das duas, ou\n"
             "      passe --planilha <caminho>."
             % (os.path.basename(__file__), os.getcwd()))


def limpar(texto):
    """Uma linha só, sem quebra e sem espaço duplicado."""
    return " ".join((texto or "").split())


def encurtar_objetivo(texto):
    """Primeiro corte mecânico do slide 3: fora a enumeração de etapas.

    Não é o resumo final — é o objetivo do Oráculo já sem o que a régua manda
    tirar, para quem for condensar não ter que garimpar. Corta em
    'Contempla:' porque é onde os textos passam a listar etapas separadas
    por ponto-e-vírgula, e tira as frases de volumetria e de processo
    anterior, que não descrevem o que o robô faz.
    """
    t = limpar(texto)
    t = re.split(r"(?i)\bcontempla\s*:", t)[0].strip()
    frases = re.split(r"(?<=\.)\s+", t)
    fora = re.compile(r"(?i)volume|lançamentos/m|substitui um processo|"
                      r"hoje 100% manual|24/7|horário|janela de execução")
    frases = [f for f in frases if not fora.search(f)]
    return " ".join(frases).strip(" ;,.") or t


# ------------------------------------------------------------------- dados
def dados_execucoes(tabelas, ini, fim, quebra, robo=None):
    """(grafico_execucoes, assertividade, {status: total}, {status: balde},
    {(ano, mês): {status: total}})."""
    import execucoes
    import status as status_mod
    linhas = execucoes.consultar(tabelas, ini, fim)
    print("linhas retornadas: %d\n" % len(linhas))
    buckets = execucoes.apurar(linhas, ini, fim)
    totais, pct = execucoes.relatorio(buckets, robo)
    soma = OrderedDict()
    for b in buckets.values():
        for st, n in b.items():
            soma[st] = soma.get(st, 0) + n
    baldes = status_mod.apurar(soma, robo)[2]
    if not quebra:
        return (execucoes.bloco_params(buckets, totais, pct), pct, soma,
                baldes, buckets)
    print()
    q = execucoes.apurar_quebra(
        execucoes.consultar_quebra(tabelas, ini, fim, quebra), ini, fim)
    categorias = execucoes.relatorio_quebra(q, quebra)
    # total da quebra em variável própria: "soma" é o {status: total} que o
    # valor gerado usa, e sobrescrevê-la com um int derrubava o script
    total_quebra = sum(sum(b.values()) for b in q.values())
    if total_quebra != sum(totais):
        print("\nATENÇÃO: a quebra soma %d e os status somam %d — não bate."
              % (total_quebra, sum(totais)))
    return (execucoes.bloco_params_quebra(q, categorias, pct), pct, soma,
            baldes, buckets)


VALOR_LOCAL = os.path.join(RAIZ, "valor-local.json")


def config_valor(codigo):
    """O bloco do robô no valor-local.json, ou {}.

    O arquivo fica fora do git (a chave é o código do robô e os números são
    do cliente). Formato:

        {"ABC01": {"minutos_por_item": 4, "custo_hora": 55,
                   "entregas": {"<status de sucesso>": "<frase do slide>"}}}
    """
    def bloco(caminho):
        if not caminho or not os.path.exists(caminho):
            return {}
        dados = json.load(io.open(caminho, encoding="utf-8"))
        for k, v in dados.items():
            if not k.startswith("_") and codigo and mesmo_codigo(k, codigo):
                return v
        return {}

    # ATE_VALOR_EXTRA: tempo, custo e frases aprovados numa conversa do chat,
    # valendo só nesta execução, por cima do valor-local.json (que o chat não
    # grava). Mesmo formato.
    cfg = dict(bloco(VALOR_LOCAL))
    extra = bloco(os.environ.get("ATE_VALOR_EXTRA"))
    if extra:
        entregas = dict(cfg.get("entregas") or {})
        entregas.update(extra.get("entregas") or {})
        cfg.update({k: v for k, v in extra.items() if k != "entregas"})
        if entregas:
            cfg["entregas"] = entregas
    return cfg


def milhar(n):
    return "{:,}".format(int(n)).replace(",", ".")


def valor_gerado(soma, baldes, cfg):
    """itens entregues e a lista de entregas, a partir dos status de sucesso.

    Com "entregas" no valor-local.json, contam só os status mapeados, cada um
    com a frase de negócio dele. Sem isso, entra todo status de sucesso com o
    texto cru e um REVISAR — status de sistema não é frase de diretoria.
    """
    import status as status_mod
    frases = cfg.get("entregas") or {}
    alvo = {normalizar(k): v for k, v in frases.items()}
    entregas, itens = [], 0
    for st, n in sorted(soma.items(), key=lambda x: -x[1]):
        if baldes.get(st) != status_mod.SUCESSO or not n:
            continue
        if alvo:
            frase = alvo.get(normalizar(st))
            if frase is None:
                continue
            entregas.append("**%s** %s" % (milhar(n), frase))
        else:
            entregas.append("%s**%s** %s" % (REVISAR, milhar(n), st.lower()))
        itens += n
    if alvo and not entregas:
        print("ATENÇÃO: nenhum status do valor-local.json apareceu no período.")
    bloco = OrderedDict([
        ("itens_entregues", itens),
        ("minutos_por_item", cfg.get("minutos_por_item")),
        ("custo_hora", cfg.get("custo_hora")),
        ("entregas", entregas),
    ])
    # Sem tempo/custo do cliente, entra a REFERÊNCIA BASE (_referencia do
    # valor-local.json) — marcada como estimativa no slide e avisada a quem
    # pediu o ATE. Campo que o cliente informou nunca é trocado.
    ref = referencia_valor()
    usados = []
    # Tempo estimado pela Yank a partir do Oráculo (o que o robô faz), aprovado
    # pela gestora e gravado no valor-local.json com "estimado": [campos] e
    # "origem_estimativa". Continua estimativa: o slide marca, e o número do
    # cliente, quando vier, substitui.
    estimados = [c for c in (cfg.get("estimado") or [])
                 if c in ("minutos_por_item", "custo_hora") and bloco[c] is not None]
    if estimados:
        bloco["estimativa_base"] = list(estimados)
        bloco["origem"] = cfg.get("origem_estimativa") or "estimados pela equipe Yank"
        print("\nVALOR ESTIMADO: %s do valor-local.json é estimativa da Yank (%s)."
              % (" e ".join(estimados), bloco["origem"]))
    if ref:
        for campo in ("minutos_por_item", "custo_hora"):
            if bloco[campo] is None and ref.get(campo) is not None:
                bloco[campo] = ref[campo]
                usados.append(campo)
    if usados:
        partes = []
        if "minutos_por_item" in usados:
            partes.append("tempo manual de %s min por item" % decimal_br(ref["minutos_por_item"]))
        if "custo_hora" in usados:
            partes.append("custo de R$ %s/h" % decimal_br(ref["custo_hora"], 2))
        origem_ref = "da referência base, a confirmar com o cliente (%s)" % " e ".join(partes)
        bloco["origem"] = ("%s; %s" % (bloco["origem"], origem_ref)
                           if bloco.get("origem") else origem_ref)
        bloco["estimativa_base"] = list(bloco.get("estimativa_base") or []) + usados
        print("\nVALOR ESTIMADO: o cliente não informou %s. Usei a referência base: %s.\n"
              "  Base: %s. Avise quem pediu o ATE que é estimativa."
              % (" nem ".join("o tempo manual" if c == "minutos_por_item" else "o custo/hora" for c in usados),
                 " e ".join(partes), ref.get("fonte", "referência interna")))
    return bloco


def decimal_br(v, casas=1):
    t = ("{:,.%df}" % casas).format(float(v))
    t = t.replace(",", "X").replace(".", ",").replace("X", ".")
    return t[:-2] if casas and t.endswith(",0") else t


def referencia_valor():
    """O bloco "_referencia" do valor-local.json: tempo e custo de um
    cliente com dados reais, usados como estimativa para quem não informou.
    Fica no arquivo LOCAL (é dado de cliente). Sem ele, "a confirmar"."""
    if not os.path.exists(VALOR_LOCAL):
        return None
    ref = json.load(io.open(VALOR_LOCAL, encoding="utf-8")).get("_referencia")
    return ref if isinstance(ref, dict) else None


def dados_glpi(cliente, ini, fim, codigos):
    """(grafico_sla, disponibilidade, pistas de melhoria, chamados do robô
    com descrição e solução) numa sessão só.

    O SLA sai sempre com --tudo: o gráfico é volume, e volume não se filtra.
    A linha de exclusões sai junto, para o ATE e o Dashboard Sustain não
    contarem histórias diferentes sem ninguém perceber."""
    import glpi_sla
    sess = glpi_sla.abrir_sessao()
    try:
        chamados = glpi_sla.buscar_chamados(sess, cliente)
        print("chamados lidos para %r: %d\n" % (cliente, len(chamados)))
        buckets = glpi_sla.apurar(chamados, ini, fim, True)
        glpi_sla.relatorio_exclusoes(
            glpi_sla.contar_exclusoes(chamados, buckets), True)
        print()
        glpi_sla.relatorio(buckets)
        disp, pistas = None, None
        if codigos:
            print()
            d = glpi_sla.disponibilidade(chamados, ini, fim, codigos)
            glpi_sla.relatorio_disponibilidade(d, codigos)
            disp = OrderedDict((k, v) for k, v in d.items()
                               if not k.startswith("_"))
            if d["percentual"] is not None:
                disp["percentual"] = round(d["percentual"], 3)
            pistas = pistas_de_melhoria(glpi_sla, chamados, buckets, codigos)
            # na mesma sessão: descrição e solução dos chamados do robô, que
            # viram as evidências dos slides 6 a 8 (evidencias.py)
            import evidencias
            robo_chamados = evidencias.chamados_do_robo(sess, chamados, codigos, ini, fim)
        else:
            robo_chamados = []
        return glpi_sla.bloco_params(buckets), disp, pistas, robo_chamados
    finally:
        try:
            glpi_sla._req(glpi_sla.BASE + "/killSession",
                          {"App-Token": glpi_sla.APP, "Session-Token": sess})
        except Exception:                              # noqa: BLE001
            pass


def pistas_de_melhoria(glpi_sla, chamados, buckets, codigos):
    """Quantos chamados de Melhoria e de Sustentação o robô teve no período.

    Os títulos do GLPI repetem a categoria, então não dá para tirar dali O
    QUE foi feito — o número só lembra quem escreve de onde procurar."""
    alvo = {c.upper() for c in codigos}
    cont = OrderedDict([("Melhoria", 0), ("Sustenta", 0)])
    for t in chamados:
        if glpi_sla._no_do_chamado(t).upper() not in alvo:
            continue
        ab = glpi_sla._dt(t.get(str(glpi_sla.F_ABERTURA)))
        if not ab or (ab.year, ab.month) not in buckets:
            continue
        cat = t.get(str(glpi_sla.F_CATEG)) or ""
        for k in cont:
            if k in cat:
                cont[k] += 1
    return cont


# Status que são falha de SISTEMA EXTERNO (API, portal, rede) e não do robô.
# O robô detectou, registrou e seguiu — é o "falhas de API identificadas
# automaticamente" do slide 4. Só padrões inequívocos; o resto não conta.
EXTERNO = re.compile(
    r"status code 5\d\d|\b5\d\d\b.*(error|erro)|socket hang up|econnreset|"
    r"econnrefused|etimedout|timed? ?out|tempo esgotado|indisponivel|"
    r"fora do ar|instabilidade|bad gateway|service unavailable", re.I)


def grupo_do_status(st, balde):
    """sucesso | externo | negocio | falha — a régua do volume e da prevenção.

    "externo" é falha de API/portal/rede que o robô DETECTOU e registrou; no
    balde da assertividade ela continua onde o status-local.json pôs."""
    import status as status_mod
    if balde == status_mod.SUCESSO:
        return "sucesso"
    if EXTERNO.search(normalizar(st)):
        return "externo"
    return "negocio" if balde == status_mod.NEGOCIO else "falha"


def contagem_de_prevencao(soma, baldes):
    cont = OrderedDict((g, 0) for g in ("sucesso", "externo", "negocio", "falha"))
    for st, n in soma.items():
        cont[grupo_do_status(st, baldes.get(st))] += n
    print("prevenção: externo=%d  exceção de negócio=%d  falha do robô=%d"
          % (cont["externo"], cont["negocio"], cont["falha"]))
    return cont


def bloco_prevencao(cont, sla, disp, pct):
    """Slide 'O que fizemos para evitar falhas': três destaques com número.

    Os números saem do banco e do GLPI; as frases são genéricas de propósito
    e vêm com REVISAR — quem conhece o robô troca pelo que aconteceu. Nada
    aqui fala em reprocessamento: o banco guarda só o status final, não a
    retentativa."""
    candidatos = []
    if cont["externo"]:
        candidatos.append(OrderedDict([
            ("numero", milhar(cont["externo"])),
            ("titulo", "falhas de API detectadas"),
            ("texto", REVISAR + "Erros dos sistemas externos identificados e "
                      "registrados automaticamente, sem parar a operação.")]))
    if cont["negocio"]:
        candidatos.append(OrderedDict([
            ("numero", milhar(cont["negocio"])),
            ("titulo", "casos fora da regra"),
            ("texto", REVISAR + "Itens que não atendiam à regra de negócio, "
                      "separados automaticamente antes de seguir no processo.")]))
    total = sum(sla["chamados"]) if sla else 0
    if total:
        dentro = sum(sla["dentro_do_sla"])
        candidatos.append(OrderedDict([
            ("numero", "%d de %d" % (dentro, total)),
            ("titulo", "chamados no SLA"),
            ("texto", "Chamados do trimestre resolvidos dentro do prazo "
                      "acordado.")]))
    if pct is not None:
        candidatos.append(OrderedDict([
            ("numero", ("%.1f%%" % (int(pct * 10) / 10.0)).replace(".", ",")),
            ("titulo", "de assertividade"),
            ("texto", "Execuções sem falha do robô; exceção de negócio conta "
                      "como acerto.")]))
    if not candidatos:
        return None
    return OrderedDict([
        ("destaques", candidatos[:3]),
        ("faixa", OrderedDict([
            ("titulo", "**Operação** protegida"),
            ("texto", REVISAR + "o que a equipe fez no trimestre para evitar "
                      "falhas: causas de chamado tratadas, ajustes, "
                      "monitoramento.")])),
    ])


def bloco_volume(por_mes, baldes, cfg):
    """Slide 'Volume processado': uma linha por entrega, uma coluna por mês.

    As linhas de sucesso usam a frase do valor-local.json (sem número na
    frente — o número está nas colunas); depois vêm os casos barrados, as
    falhas externas detectadas e o total."""
    if not por_mes:
        return None
    meses = list(por_mes.keys())
    frases = {normalizar(k): v for k, v in (cfg.get("entregas") or {}).items()}

    def linha(rotulo, filtro, destaque=False):
        vals = [sum(n for st, n in por_mes[m].items() if filtro(st))
                for m in meses]
        d = OrderedDict([("rotulo", rotulo), ("valores", vals + [sum(vals)])])
        if destaque:
            d["destaque"] = True
        return d

    linhas = []
    todos = OrderedDict()
    for m in meses:
        for st, n in por_mes[m].items():
            todos[st] = todos.get(st, 0) + n
    for st, n in sorted(todos.items(), key=lambda x: -x[1]):
        if grupo_do_status(st, baldes.get(st)) != "sucesso" or not n:
            continue
        if frases and normalizar(st) not in frases:
            continue
        rotulo = frases.get(normalizar(st)) or REVISAR + st.lower()
        linhas.append(linha(rotulo[:1].upper() + rotulo[1:],
                            lambda x, st=st: x == st))
    for grupo, rotulo in (("negocio", "Casos fora da regra, separados automaticamente"),
                          ("externo", "Falhas de API detectadas e registradas"),
                          ("falha", "Falhas do robô")):
        l = linha(rotulo, lambda x, g=grupo: grupo_do_status(x, baldes.get(x)) == g)
        if l["valores"][-1]:
            linhas.append(l)
    linhas.append(linha("**Total processado**", lambda x: True, True))
    return OrderedDict([
        ("colunas", [MESES_NOME[m[1] - 1] for m in meses] + ["Trimestre"]),
        ("linhas", linhas),
    ])


# ---------------------------------------------------------------- programa
def opcao(nome, padrao=None):
    if nome in sys.argv:
        i = sys.argv.index(nome)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
        sys.exit("erro: %s precisa de um valor." % nome)
    return padrao


def main():
    sem_banco = "--sem-banco" in sys.argv
    robo_pedido = opcao("--robo")
    competencia = opcao("--competencia")
    planilha = opcao("--planilha")
    saida = opcao("--saida", os.path.join(RAIZ, "params.json"))

    com_valor = ("--robo", "--competencia", "--vault", "--planilha", "--saida")  # --vault: aceito e ignorado (legado)
    livres, pulando = [], False
    for a in sys.argv[1:]:
        if pulando:
            pulando = False
            continue
        if a in com_valor:
            pulando = True
        elif not a.startswith("--"):
            livres.append(a)
    if len(livres) < 3:
        sys.exit(__doc__.split("\n\n")[1].strip())
    cliente_pedido, ini, fim = livres[0], livres[1], livres[2]

    meses = rotulo_meses(ini, fim)
    competencia = competencia or meses[-1]

    print("=" * 68)
    print("PLANILHA")
    print("=" * 68)
    planilha = achar_planilha(planilha)
    print("arquivo: %s" % planilha)
    cliente, robos = resolver_robos(planilha, cliente_pedido)
    robo = escolher_robo(robos, robo_pedido)
    if len(robo["tabelas"]) > 1 and not robo["somavel"]:
        print("ATENÇÃO: %d tabelas neste robô e a OBS não diz 'pode somar'.\n"
              "         Confira as linhas %s antes de aceitar a soma."
              % (len(robo["tabelas"]),
                 ", ".join(str(n) for n in robo["linhas"])))
    print("cliente: %s" % cliente)
    print("robô:    %s" % (robo["codigo"] or robo["descricao"] or "(único)"))
    print("linha%s:  %s" % ("s" if len(robo["linhas"]) > 1 else " ",
                            ", ".join(str(n) for n in robo["linhas"])))
    print("tabela%s: %s" % ("s" if len(robo["tabelas"]) > 1 else " ",
                            ", ".join(robo["tabelas"])))
    print("quebra:  %s" % (robo["quebra"] or "não"))
    if robo["obs"]:
        print("OBS:     %s" % robo["obs"])

    print()
    print("=" * 68)
    print("ORÁCULO")
    print("=" * 68)
    # O Oráculo substituiu o vault do Obsidian (o --vault é ignorado): escopo, código pela tabela,
    # contexto da mão de obra e oportunidades no segmento. Só colunas sem
    # cifra (ver oraculo.py): contrato nunca entra no ATE.
    import oraculo
    try:
        todos_oraculo = oraculo.carregar()
    except Exception as e:
        sys.exit("não consegui ler o Oráculo (%s). Pare aqui e avise." % e)
    achados = oraculo.projetos_do_robo(todos_oraculo, cliente, robo["codigo"],
                                       robo["tabelas"])
    if not achados and robo["codigo"]:
        # código da planilha que não está no nome do projeto: tenta a tabela
        achados = oraculo.projetos_do_robo(todos_oraculo, cliente, None,
                                           robo["tabelas"])
    proj = None
    if len(achados) == 1:
        proj = achados[0]
    elif achados:
        print("ATENÇÃO: as tabelas casam com mais de um projeto do Oráculo:\n  %s\n"
              "         Repita com --robo <código> para escolher."
              % "\n  ".join(p["nome"] for p in achados))
    if proj and not robo["codigo"] and proj["codigo"]:
        # OBS sem código: o Oráculo diz de quem é a tabela
        robo["codigo"] = proj["codigo"]
        print("código:  %s (a OBS não tem código; achado pela tabela no Oráculo)"
              % robo["codigo"])
    objetivo = limpar(proj["objetivo"]) if proj and proj["objetivo"] else None
    if proj:
        origem = "Oráculo, projeto %r (id %d), campo objetivo" % (proj["nome"], proj["id"])
        print("projeto: %s" % proj["nome"])
        for k in ("SISTEMA", "FEATURE", "SEG_PROJETO"):
            print("%-8s %s" % (k.lower()[:7] + ":", " | ".join(proj[k]) or "—"))
    else:
        origem = ("nenhum projeto do cliente %r no Oráculo para as tabelas %s. "
                  "Pare e peça o escopo." % (cliente, ", ".join(robo["tabelas"])))
    print("origem:  %s" % origem)
    if objetivo:
        curto = encurtar_objetivo(objetivo)
        print()
        print("--- escopo, original (%d caracteres) ---" % len(objetivo))
        print(objetivo)
        print()
        print("--- escopo, sem a enumeração de etapas (%d caracteres) ---"
              % len(curto))
        print(curto)
        print("    a régua são ~200 caracteres, numa faixa do slide 2. %s"
              % ("cabe." if len(curto) <= 200 else
                 "AINDA PRECISA CONDENSAR — resumir, não truncar."))
    else:
        curto = None

    bloco_exec, pct, bloco_sla = None, None, None
    soma, baldes, disp, pistas, por_mes = {}, {}, None, None, None
    robo_chamados = []
    codigos = [robo["codigo"]] if robo["codigo"] else []
    if not sem_banco:
        print()
        print("=" * 68)
        print("EXECUÇÕES (banco)")
        print("=" * 68)
        bloco_exec, pct, soma, baldes, por_mes = dados_execucoes(
            robo["tabelas"], ini, fim, robo["quebra"], etiqueta_do_robo(robo))
        print()
        print("=" * 68)
        print("CHAMADOS (GLPI, com --tudo)")
        print("=" * 68)
        bloco_sla, disp, pistas, robo_chamados = dados_glpi(cliente, ini, fim, codigos)

    print()
    print("=" * 68)
    print("SEGMENTO (Oráculo)")
    print("=" * 68)
    if proj:
        segmento, origem_seg = oraculo.oportunidades(todos_oraculo, proj)
    else:
        segmento, origem_seg = None, "robô não achado no Oráculo"
    print("origem:  %s" % origem_seg)
    for item in segmento or []:
        print("  - %s" % item.replace("**", ""))

    textos = None
    if not sem_banco:
        print()
        print("=" * 68)
        print("EVIDÊNCIAS DO TRIMESTRE (GLPI, git, Oráculo, banco)")
        print("=" * 68)
        import evidencias
        # o repositório do robô agora vem do Oráculo; pendências e último
        # commit eram do vault e deixam de existir (sem clone, os commits
        # saem "não deu para ler" em vez de inventados)
        nota_robo = ({"repositorio": proj["repositorios"][0]}
                     if proj and proj["repositorios"] else None)
        externo = sum(n for st, n in soma.items()
                      if grupo_do_status(st, baldes.get(st)) == "externo")
        excecoes_top = sorted(((st, n) for st, n in soma.items()
                               if grupo_do_status(st, baldes.get(st)) == "negocio"),
                              key=lambda x: -x[1])[:3]
        falhas_top = sorted(((st, n) for st, n in soma.items()
                             if grupo_do_status(st, baldes.get(st)) == "falha"),
                            key=lambda x: -x[1])[:2]
        ev = evidencias.coletar(robo_chamados, codigos, ini, fim, nota_robo,
                                [], robo["tabelas"],
                                sum(soma.values()), externo, excecoes_top, falhas_top)
        textos = evidencias.redigir(ev)
        evidencias.relatorio(ev, textos)

    params = OrderedDict()
    params["cliente"] = cliente
    params["competencia"] = competencia
    params["escopo"] = ((REVISAR + "condensar para ~200 caracteres. ") + curto
                        if curto else REVISAR + "objetivo do robô: não achei no Oráculo")
    params["grafico_execucoes"] = bloco_exec or OrderedDict([
        ("titulo", "Execuções - %s" % ", ".join(meses)),
        ("meses", meses),
        ("execucoes", [0] * len(meses)),
    ])
    # número, não frase: o gerar.py formata o cartão (com piso, 99,96 -> 99,9)
    params["grafico_execucoes"]["assertividade"] = (
        round(pct, 2) if pct is not None else None)
    params["grafico_sla"] = bloco_sla or OrderedDict([
        ("meses", meses),
        ("chamados", [0] * len(meses)),
        ("dentro_do_sla", [0] * len(meses)),
    ])

    cfg_valor = config_valor(robo["codigo"])
    params["valor_gerado"] = valor_gerado(soma, baldes, cfg_valor)
    if proj and cfg_valor.get("minutos_por_item") is None:
        # Sem tempo do cliente: quem gera o ATE PROPÕE o tempo manual por
        # item a partir do que o Oráculo diz do robô, mostra a conta e grava
        # no valor-local.json (com "estimado") só depois que a gestora aprovar.
        ctx = oraculo.contexto_mao_de_obra(proj)
        print()
        print("=" * 68)
        print("MÃO DE OBRA — proponha o tempo manual por item (Oráculo)")
        print("=" * 68)
        print("objetivo: %s" % ctx["objetivo"])
        print("sistemas: %s" % (" | ".join(ctx["sistemas"]) or "—"))
        print("features: %s" % (" | ".join(ctx["features"]) or "—"))
        print("item entregue = status de sucesso; %s itens no trimestre."
              % milhar(params["valor_gerado"]["itens_entregues"] or 0))
        print('grave depois do ok: "%s": {"minutos_por_item": N, '
              '"estimado": ["minutos_por_item"], "origem_estimativa": '
              '"estimados pela equipe Yank a partir do escopo do robô"}'
              % (robo["codigo"] or "<código>"))
    if not cfg_valor:
        print("\nsem bloco de %r no valor-local.json: entregas com o texto "
              "do status e horas/economia 'a confirmar'." % robo["codigo"])
    params["disponibilidade"] = disp
    if por_mes:
        cont = contagem_de_prevencao(soma, baldes)
        params["volume_processado"] = bloco_volume(por_mes, baldes, cfg_valor)
        params["prevencao"] = bloco_prevencao(cont, bloco_sla, disp, pct)
        if params["prevencao"] and textos:
            params["prevencao"]["faixa"] = OrderedDict([
                ("titulo", "**Operação** protegida"), ("texto", textos["faixa"])])

    pista = ("o GLPI tem %d chamado(s) de Melhoria e %d de Sustentação deste "
             "robô no trimestre" % (pistas["Melhoria"], pistas["Sustenta"])
             if pistas else "confira os chamados de Melhoria do robô no GLPI")
    # Slides 7 e 8 saem das evidências (evidencias.py); sem banco/GLPI, ficam
    # os marcadores de antes para a gestora escrever.
    entregue = textos["entregue"] if textos else [REVISAR + pista]
    evitar = (textos["evitar_falhas"] if textos else
              [REVISAR + "ajustes, prevenções, causas de chamado tratadas"])
    proximas = textos["proximas"] if textos else [REVISAR + "escreva na mensagem do pedido"]
    params["melhorias"] = OrderedDict([
        ("esquerda", [OrderedDict([
            ("topico", "O que foi entregue no robô"), ("itens", entregue)])]),
        ("direita", [OrderedDict([
            ("topico", "O que fizemos para evitar falhas"), ("itens", evitar)])]),
    ])
    params["proximas_evolucoes"] = OrderedDict([
        ("esquerda", [OrderedDict([
            ("topico", "Próximas evoluções"), ("itens", proximas)])]),
        ("direita", [OrderedDict([
            ("topico", "Oportunidades no segmento"),
            ("itens", segmento or [REVISAR + origem_seg])])]),
    ])

    import ambiente
    ambiente.pode_escrever(saida)          # pelo chat: só na pasta da conversa
    with io.open(saida, "w", encoding="utf-8") as f:
        json.dump(params, f, ensure_ascii=False, indent=2)
        f.write("\n")

    pendentes = [k for k, v in params.items()
                 if REVISAR in json.dumps(v, ensure_ascii=False)]
    print()
    print("=" * 68)
    print("escrito: %s" % saida)
    if sem_banco:
        print("(--sem-banco: gráficos zerados, sem entregas nem "
              "disponibilidade, de propósito)")
    print("ainda com REVISAR: %s" % (", ".join(pendentes) or "nada"))
    print()
    print("depois de revisar:")
    print("    python gerar.py %s ATE-%s-%s.pptx --conferir"
          % (os.path.basename(saida), cliente.split()[0],
             competencia.replace("/", "")))


if __name__ == "__main__":
    main()
