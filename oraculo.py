# -*- coding: utf-8 -*-
"""Oráculo: o catálogo de robôs da Yank, no mesmo banco (tabelas oraculo_*).

    python oraculo.py "<cliente>" [--robo <código>]

Substitui o vault do Obsidian como fonte do ATE:

    oraculo_projeto        objetivo (escopo do slide 2), tabela_banco (robô
                           -> tabela -> código), indústria e segmento
    oraculo_projeto_item   SISTEMA, FEATURE e SEG_PROJETO: contexto para a
                           estimativa de mão de obra e as oportunidades no
                           segmento (FEATURE de OUTROS clientes do mesmo
                           SEG_PROJETO, sem nome de cliente)
    oraculo_projeto_repositorio  repositório do robô (commits, slides 6-8)

SOMENTE LEITURA, e só colunas em texto puro. As colunas *_enc (contrato:
valores, status, vigência, observações, cancelado) NUNCA entram num SELECT
daqui: o ATE não mostra contrato, esta máquina não tem a chave, e ler o
contrato por fora do app pularia a auditoria LEITURA_SENSIVEL do Oráculo.
"""
import re
import sys
import unicodedata
from collections import OrderedDict

CODIGO = re.compile(r"^\s*([A-Z]{2,4}\d{2,3})\b")

# Colunas permitidas, escritas uma a uma de propósito: nada de SELECT *, que
# traria as *_enc junto.
SQL_PROJETOS = """
SELECT p.id, p.nome, p.objetivo, p.tabela_banco, p.usa_ia, p.plataforma,
       p.industria, p.seguimento_cliente, c.id AS cliente_id, c.nome AS cliente
  FROM oraculo_projeto p
  JOIN oraculo_cliente c ON c.id = p.cliente_id
"""
SQL_ITENS = "SELECT projeto_id, tipo, valor FROM oraculo_projeto_item"
SQL_REPOS = "SELECT projeto_id, nome, url FROM oraculo_projeto_repositorio ORDER BY id"


def normalizar(texto):
    t = unicodedata.normalize("NFD", texto or "")
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t.lower()).split())


def carregar():
    """Todos os projetos, com listas e repositórios. Uma conexão, três SELECTs."""
    import execucoes
    con = execucoes.conectar()
    try:
        with con.cursor() as cur:
            cur.execute(SQL_PROJETOS)
            projetos = OrderedDict((r["id"], dict(r)) for r in cur.fetchall())
            for p in projetos.values():
                m = CODIGO.match(p["nome"] or "")
                p["codigo"] = m.group(1) if m else ""
                p["tabelas"] = [t.strip().lower() for t in
                                re.split(r"[,;\s]+", p["tabela_banco"] or "") if t.strip()]
                p["SISTEMA"], p["FEATURE"], p["SEG_PROJETO"], p["ARTEFATO"] = [], [], [], []
                p["repositorios"] = []
            cur.execute(SQL_ITENS)
            for r in cur.fetchall():
                if r["projeto_id"] in projetos:
                    projetos[r["projeto_id"]].setdefault(r["tipo"], []).append(r["valor"])
            cur.execute(SQL_REPOS)
            for r in cur.fetchall():
                if r["projeto_id"] in projetos:
                    projetos[r["projeto_id"]]["repositorios"].append(r["url"])
    finally:
        con.close()
    return list(projetos.values())


def mesmo_cliente(nome_oraculo, nome_planilha):
    """'Cliente Exemplo' casa com 'Cliente Exemplo' e com 'Cliente'. Compara as
    palavras do nome mais curto como prefixo do mais longo."""
    a, b = normalizar(nome_oraculo).split(), normalizar(nome_planilha).split()
    if not a or not b:
        return False
    curto, longo = (a, b) if len(a) <= len(b) else (b, a)
    return longo[:len(curto)] == curto


def projetos_do_robo(projetos, cliente, codigo=None, tabelas=()):
    """Projetos do cliente que são este robô: pelo código no nome ou pela
    tabela (igual ou com o mesmo prefixo: a planilha traz 'yank_000123', o
    Oráculo traz 'yank_000123_filtros')."""
    alvos = [t.strip().lower() for t in tabelas if t]
    achados = []
    for p in projetos:
        if not mesmo_cliente(p["cliente"], cliente):
            continue
        if codigo and p["codigo"] and p["codigo"].upper() == codigo.upper():
            achados.append(p)
            continue
        if not codigo and any(t == a or t.startswith(a + "_")
                              for t in p["tabelas"] for a in alvos):
            achados.append(p)
    return achados


# ------------------------------------------------ oportunidades detalhadas
#
# O assunto sozinho ("Emissão de certificados/documentos") é genérico demais
# para a diretoria do cliente. O detalhe vem do `objetivo` dos robôs de OUTROS
# clientes — limpo antes de sair daqui: nome de cliente, cliente final, código
# de robô, volume e sistema próprio de um cliente só NUNCA saem.

# sistemas que não dizem nada do fluxo (a Yank usa em todo robô)
SISTEMAS_GENERICOS = {normalizar(s) for s in (
    "Painel Yank", "Portal Yank", "E-mail", "Planilha", "Planilhas", "Planilha (Excel)",
    "Pasta compartilhada", "Banco de Dados", "Word", "Excel", "Painel/BI", "SharePoint",
    "Google Drive", "OneDrive", "ILovePDF", "Quebra de captcha")}


def _base_sistema(s):
    """'DataVale (ERP)' -> 'DataVale'; 'SigSif (MAPA)' -> 'SigSif'."""
    return re.sub(r"\s*\(.*?\)\s*", " ", s or "").strip()


def _clientes_por_sistema(projetos):
    cont = {}
    for p in projetos:
        for s in p["SISTEMA"]:
            cont.setdefault(normalizar(_base_sistema(s)), set()).add(p["cliente_id"])
    return cont


# palavras de nome de cliente que são comuns demais para mascarar sozinhas
PALAVRAS_COMUNS = {normalizar(w) for w in (
    "grupo", "rede", "agencia", "um", "brasil", "santa", "rio", "master", "lote", "one", "sao",
    "da", "de", "do", "dos", "das", "e", "and", "corporation", "consulting", "imoveis",
    "farmaceutica", "academias", "navegacao", "incorporadora", "leiloes", "engineering", "organicos",
    "frigorifico", "agro")}


def _mascaras_de_cliente(nomes):
    """Regex dos nomes de cliente: o nome inteiro e a 1ª palavra distintiva
    também como COMEÇO de palavra ("Acme" pega "AcmeNet"). Sensível a
    maiúscula na palavra solta, para não pegar palavra comum."""
    inteiros, palavras = set(), set()
    for n in nomes:
        n = (n or "").strip()
        if len(n) >= 3:
            inteiros.add(n)
        for w in re.split(r"[\s/&]+", n):
            if len(w) >= 4 and normalizar(w) not in PALAVRAS_COMUNS and w[:1].isupper():
                palavras.add(w)
    def parecido(w):
        # "Acmel" também como "Acme1": l/1, o/0, i/1 trocados de propósito ou por engano
        troca = {"l": "[l1]", "o": "[o0]", "i": "[i1]", "L": "[L1]", "O": "[O0]", "I": "[I1]"}
        return "".join(troca.get(c, re.escape(c)) for c in w)
    regs = [re.compile(r"(?i)(?<!\w)" + re.escape(n) + r"(?!\w)") for n in sorted(inteiros, key=len, reverse=True)]
    regs += [re.compile(r"(?<!\w)" + parecido(w) + r"\w*") for w in sorted(palavras, key=len, reverse=True)]
    return regs


def limpar_objetivo(texto, mascaras):
    """Texto do objetivo sem nada que identifique outro cliente."""
    t = " ".join((texto or "").split())
    # parênteses de bastidor ("(EF compartilhada com o …)")
    t = re.sub(r"(?i)\s*\([^)]*\b(compartilhad|EF\b|idem)[^)]*\)", "", t)
    # frases de volume e de bastidor
    t = re.sub(r"(?i)[^.]*\b(volumetria|volume de|execu[cç][aã]o di[aá]ria|EF compartilhada)\b[^.]*\.?", "", t)
    # volume solto ("~N consultas/dia") e assunto comercial de outro cliente
    t = re.sub(r"\s*[—-]?\s*~?\d[\d.,]*\s*\w+\s*/\s*(?:dia|m[eê]s|semana|hora|ano)\b", "", t)
    t = re.sub(r"(?i)[^.]*\b(fornecedor anterior|mensalidade|contrato|cobrava|cobran[cç]a por)\b[^.]*\.?", "", t)
    # parênteses com número ("~43 hotéis", "4 regras") e códigos de robô
    t = re.sub(r"\s*\([^)]*\d[^)]*\)", "", t)
    t = re.sub(r"(?i)\bfase\s+\d+(?:\s+e\s+fase\s+\d+)?\.?", "", t)
    t = re.sub(r"\b[A-Z]{2,4}\d{2,3}\b", "", t)
    # cliente final e rede/grupo nomeados
    t = re.sub(r"(?i)\bcliente\s+final\s*:?\s*[^,.;]+", "o cliente final", t)
    t = re.sub(r"\b(?:para|da|de|do|na|no)\s+(?:a\s+|o\s+)?(?:rede|grupo)\s+(?:[A-ZÀ-Ú][\w&-]*\s?)+",
               "para o cliente ", t)
    # nomes de cliente do Oráculo, também dentro de nome de sistema ("AcmeNet")
    for r in mascaras:
        t = r.sub("[cliente]", t)
    t = re.sub(r"\s+([,.;:])", r"\1", re.sub(r"\s{2,}", " ", t)).strip(" ,;:-")
    return t


def detalhar_oportunidades(projetos, proprio, limite=4):
    """Para cada assunto que outros clientes do MESMO SEG_PROJETO têm e este
    cliente não tem: o que os robôs fazem (objetivo limpo), os sistemas de
    mercado que usam, quais deles o cliente já usa, em quantos clientes e
    robôs roda — e os robôs do PRÓPRIO cliente que já fazem algo parecido.

    É a matéria-prima para quem escreve o slide 8 comparar ANTES de sugerir."""
    areas = {normalizar(s) for s in proprio["SEG_PROJETO"]}
    if not areas:
        return None, "o projeto não tem SEG_PROJETO no Oráculo"
    meus = [p for p in projetos if p["cliente_id"] == proprio["cliente_id"]]
    ja_tem = {normalizar(f) for p in meus for f in p["FEATURE"]}
    meus_sistemas = {normalizar(_base_sistema(s)) for p in meus for s in p["SISTEMA"]} - SISTEMAS_GENERICOS
    por_sistema = _clientes_por_sistema(projetos)
    mascaras = _mascaras_de_cliente({p["cliente"] for p in projetos if p["cliente"]})

    grupos = OrderedDict()
    for p in projetos:
        if p["cliente_id"] == proprio["cliente_id"]:
            continue
        if not areas & {normalizar(s) for s in p["SEG_PROJETO"]}:
            continue
        for f in p["FEATURE"]:
            if normalizar(f) not in ja_tem:
                grupos.setdefault(f, []).append(p)

    detalhes = []
    for assunto, robos in grupos.items():
        clientes = {r["cliente_id"] for r in robos}
        sist = OrderedDict()
        for r in robos:
            for s in r["SISTEMA"]:
                b = _base_sistema(s)
                k = normalizar(b)
                if k in SISTEMAS_GENERICOS or any(m.search(b) for m in mascaras):
                    continue
                nome, n = sist.get(k, (b, 0))          # SigSif = SIGSIF
                sist[k] = (nome, n + 1)
        sistemas = [v[0] for v in sorted(sist.values(), key=lambda x: -x[1])]
        descricoes = []
        # a descrição que se sustenta sozinha ("Mesmo fluxo de…" não) e diz o
        # bastante: a de tamanho mais perto de ~180 caracteres vem primeiro
        for d in sorted((limpar_objetivo(r["objetivo"], mascaras) for r in robos),
                        key=lambda d: (bool(re.match(r"(?i)(mesmo|idem|igual)\b", d)), abs(len(d) - 180))):
            if d and d not in descricoes:
                descricoes.append(d)
        # robôs do próprio cliente com sistema de mercado em comum: pode já
        # fazer parte do fluxo (ou ser a porta de entrada)
        alvo = {normalizar(s) for s in sistemas}
        parecidos = [OrderedDict([("robo", m["codigo"] or m["nome"]),
                                  ("objetivo", " ".join((m["objetivo"] or "").split())[:220])])
                     for m in meus if alvo & {normalizar(_base_sistema(s)) for s in m["SISTEMA"]}]
        detalhes.append(OrderedDict([
            ("assunto", assunto),
            ("clientes", len(clientes)),
            ("robos", len(robos)),
            ("sistemas", sistemas[:6]),
            ("em_comum", [s for s in sistemas if normalizar(s) in meus_sistemas]),
            ("descricoes", descricoes[:3]),
            ("parecidos_no_cliente", parecidos),
        ]))
    detalhes.sort(key=lambda d: (-d["clientes"], -len(d["em_comum"]), d["assunto"]))
    origem = "segmento %s, %d assunto(s) em outros clientes" % (" | ".join(proprio["SEG_PROJETO"]), len(detalhes))
    return detalhes[:limite], origem


def item_do_slide(d):
    """Rascunho do item do slide 8 — sai com REVISAR: quem gera o ATE
    reescreve respondendo o quê, como muda o fluxo, onde já roda e para quem
    serve (ver conhecimento/05-oraculo.md)."""
    desc = d["descricoes"][0] if d["descricoes"] else "sem descrição no Oráculo"
    if len(desc) > 230:
        desc = desc[:227].rsplit(" ", 1)[0].rstrip(" ,;:") + "…"
    elif not desc.endswith("."):
        desc += "."
    return "**%s**: %s Em operação em %d cliente%s do segmento." % (
        d["assunto"], desc, d["clientes"], "s" if d["clientes"] > 1 else "")


def relatorio_oportunidades(detalhes):
    """O bloco que quem gera o ATE lê antes de escrever o slide 8."""
    if not detalhes:
        return
    for i, d in enumerate(detalhes, 1):
        print("  %d. %s  — %d cliente(s), %d robô(s)" % (i, d["assunto"], d["clientes"], d["robos"]))
        print("     sistemas:      %s" % (", ".join(d["sistemas"]) or "—"))
        print("     o cliente já usa: %s" % (", ".join(d["em_comum"]) or "nenhum desses"))
        for x in d["descricoes"]:
            print("     o que fazem:   %s" % x)
        for p in d["parecidos_no_cliente"]:
            print("     JÁ PARECIDO NO CLIENTE: %s — %s" % (p["robo"], p["objetivo"]))
    print("  -> Escreva cada item respondendo: o quê exatamente, como muda o fluxo,")
    print("     onde já roda e para quem serve. Tire o que não se encaixa no cliente.")


def contexto_mao_de_obra(p):
    """O que o Oráculo diz do trabalho que o robô substitui — base para quem
    gera o ATE PROPOR o tempo manual por item (a gestora aprova)."""
    return OrderedDict([
        ("objetivo", p["objetivo"] or ""),
        ("sistemas", p["SISTEMA"]),
        ("features", p["FEATURE"]),
        ("segmento", p["SEG_PROJETO"]),
        ("usa_ia", bool(p["usa_ia"])),
    ])


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(__doc__.split("\n\n")[1].strip())
    robo = sys.argv[sys.argv.index("--robo") + 1] if "--robo" in sys.argv else None
    todos = carregar()
    for p in [p for p in todos if mesmo_cliente(p["cliente"], args[0])
              and (not robo or p["codigo"].upper() == robo.upper())]:
        print("%s  [%s]" % (p["nome"], p["codigo"] or "sem código"))
        print("  objetivo:  %s" % p["objetivo"])
        print("  tabelas:   %s" % ", ".join(p["tabelas"]))
        for k in ("SISTEMA", "FEATURE", "SEG_PROJETO"):
            print("  %-10s %s" % (k.lower() + ":", " | ".join(p[k])))
        det, origem = detalhar_oportunidades(todos, p)
        print("  oportunidades (%s):" % origem)
        relatorio_oportunidades(det)
