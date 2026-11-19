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


def oportunidades(projetos, proprio, limite=6):
    """FEATUREs que outros clientes do MESMO SEG_PROJETO têm e este cliente
    não tem. Sai só o assunto e em quantos clientes roda: nome de cliente
    nunca (a 'industria' do Oráculo às vezes traz nome, por isso não é usada)."""
    areas = {normalizar(s) for s in proprio["SEG_PROJETO"]}
    if not areas:
        return None, "o projeto não tem SEG_PROJETO no Oráculo"
    meus = [p for p in projetos if p["cliente_id"] == proprio["cliente_id"]]
    ja_tem = {normalizar(f) for p in meus for f in p["FEATURE"]}
    por_assunto = OrderedDict()
    for p in projetos:
        if p["cliente_id"] == proprio["cliente_id"]:
            continue
        if not areas & {normalizar(s) for s in p["SEG_PROJETO"]}:
            continue
        for f in p["FEATURE"]:
            if normalizar(f) not in ja_tem:
                por_assunto.setdefault(f, set()).add(p["cliente_id"])
    ranking = sorted(por_assunto.items(), key=lambda x: (-len(x[1]), x[0]))
    itens = ["**%s** — em operação em %d cliente%s do segmento"
             % (a, len(c), "s" if len(c) > 1 else "") for a, c in ranking[:limite]]
    return itens, ("segmento %s, %d assunto(s) em outros clientes"
                   % (" | ".join(proprio["SEG_PROJETO"]), len(ranking)))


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
        itens, origem = oportunidades(todos, p)
        print("  oportunidades (%s):" % origem)
        for i in itens or []:
            print("    - %s" % i.replace("**", ""))
