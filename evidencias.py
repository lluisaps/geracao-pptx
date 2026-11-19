# -*- coding: utf-8 -*-
"""Evidências do trimestre para os slides 6, 7 e 8 — só leitura.

    python evidencias.py "<cliente>" <AAAA-MM> <AAAA-MM> --robo <código>

Os textos de "o que foi entregue", "o que fizemos para evitar falhas" e
"próximas evoluções" eram escritos de cabeça pela gestora. Agora saem de
registro, com regra fixa — e o que não tem registro é dito como tal, nunca
inventado:

    GLPI   chamados do NÓ DO ROBÔ abertos no trimestre, com descrição e
           solução (GET em /Ticket/<id> e /Ticket/<id>/ITILSolution).
           Sustentação = correção; Melhoria = evolução; Monitoramento =
           acompanhamento de rotina.
    git    commits do repositório do robô no trimestre — pelo clone local
           (pasta irmã deste projeto com o nome do repositório) ou, sem
           clone, os commits ficam "não deu para ler" (repositório pelo Oráculo).
    Oráculo  repositório do robô (oraculo_projeto_repositorio), via montar.py.
    banco  última execução do robô (para trimestre zerado) e as causas de
           exceção mais frequentes (vêm do montar.py).

Nada aqui escreve em lugar nenhum: GLPI e banco são consultados por GET e
SELECT, o git só por "git log".
"""
import io
import os
import re
import subprocess
import sys
from collections import OrderedDict
from datetime import date

RAIZ = os.path.dirname(os.path.abspath(__file__))
REVISAR = "REVISAR: "
TECNICA = re.compile(r"readme|utf-?\d|encoding|bitbucket|reposit[oó]rio|branch|commit|"
                     r"\.env|token|credencia|deploy|docker|depend[eê]ncia", re.I)
MAX_CHAMADOS = 30          # descrição + solução é um GET por chamado


# ------------------------------------------------------------------ comuns
def _limpo(t):
    import html
    t = html.unescape(html.unescape(t or ""))
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", t)).strip()


def _br(d):
    return d.strftime("%d/%m/%Y") if d else "?"


def _milhar(n):
    return "{:,}".format(int(n)).replace(",", ".")


def _limites(ini, fim):
    a0, m0 = (int(x) for x in ini.split("-"))
    a1, m1 = (int(x) for x in fim.split("-"))
    seguinte = date(a1 + (m1 == 12), m1 % 12 + 1, 1)
    return date(a0, m0, 1), seguinte


# ------------------------------------------------------------------- GLPI
def grupo_do_chamado(categoria):
    c = (categoria or "").lower()
    if "sustenta" in c or "corre" in c or "análise" in c or "analise" in c:
        return "sustentacao"
    if "melhoria" in c or "evolu" in c:
        return "melhoria"
    if "monitoramento" in c:
        return "monitoramento"
    return "outro"


def chamados_do_robo(sess, chamados, codigos, ini, fim):
    """Os chamados do nó do robô no trimestre, com descrição e solução."""
    import glpi_sla as g
    alvo = {c.upper() for c in codigos}
    d0, d1 = _limites(ini, fim)
    hdr = {"App-Token": g.APP, "Session-Token": sess}
    saida = []
    for t in chamados:
        # o nó costuma ser "<CÓDIGO> - <descrição>": compara só o código do
        # começo, com a mesma regra da disponibilidade (glpi_sla.CODIGO_ROBO)
        no = g._no_do_chamado(t).upper()
        m = g.CODIGO_ROBO.match(no)
        if (m.group(0) if m else no) not in alvo:
            continue
        ab = g._dt(t.get(str(g.F_ABERTURA)))
        if not ab or not (d0 <= ab.date() < d1):
            continue
        saida.append(t)
    saida.sort(key=lambda t: t.get(str(g.F_ABERTURA)) or "")
    ricos = []
    for t in saida[:MAX_CHAMADOS]:
        tid = t.get(str(g.F_ID))
        det = g._req(g.BASE + "/Ticket/%s" % tid, hdr)
        try:
            sols = g._req(g.BASE + "/Ticket/%s/ITILSolution" % tid, hdr) or []
        except Exception:                                  # noqa: BLE001
            sols = []
        ricos.append(OrderedDict([
            ("id", tid),
            ("abertura", str(t.get(str(g.F_ABERTURA)))[:10]),
            ("categoria", t.get(str(g.F_CATEG)) or ""),
            ("grupo", grupo_do_chamado(t.get(str(g.F_CATEG)))),
            ("titulo", _limpo(det.get("name"))[:160]),
            ("descricao", _limpo(det.get("content"))[:500]),
            ("solucao", " | ".join(_limpo(s.get("content")) for s in sols)[:500]),
        ]))
    if len(saida) > MAX_CHAMADOS:
        print("ATENÇÃO: %d chamados do robô no trimestre; li o detalhe dos %d "
              "primeiros." % (len(saida), MAX_CHAMADOS))
    return ricos


# -------------------------------------------------------------------- git
def commits_do_robo(repositorio, ini, fim):
    """(commits, origem). commits = [(data, assunto)] ou None se não deu
    para saber. Só lê: "git log" num clone local, nunca fetch nem pull."""
    if not repositorio:
        return None, "nota do robô sem repositório"
    nome = repositorio.rstrip("/").split("/")[-1].replace(".git", "")
    clone = os.path.join(os.path.dirname(RAIZ), nome)
    if not os.path.isdir(os.path.join(clone, ".git")):
        return None, "sem clone local de %s" % nome
    d0, d1 = _limites(ini, fim)
    try:
        out = subprocess.run(
            ["git", "-C", clone, "log", "--all", "--no-merges",
             "--since=%s" % d0.isoformat(), "--until=%s" % d1.isoformat(),
             "--format=%ad\t%s", "--date=short"],
            capture_output=True, text=True, encoding="utf-8", timeout=60)
    except (OSError, subprocess.TimeoutExpired) as e:
        return None, "git log falhou em %s: %s" % (nome, e)
    linhas = [l.split("\t", 1) for l in out.stdout.splitlines() if "\t" in l]
    return [(d, s.strip()) for d, s in linhas], "clone local %s (sem fetch)" % nome


# ------------------------------------------------------------------ vault
def pendencias_do_robo(raizes, codigo):
    """Linhas de Pendências.md que citam o código do robô."""
    itens = []
    for raiz in raizes:
        for pasta, _, arquivos in os.walk(raiz):
            if "Pendências.md" in arquivos or "Pendencias.md" in arquivos:
                nome = "Pendências.md" if "Pendências.md" in arquivos else "Pendencias.md"
                for l in io.open(os.path.join(pasta, nome), encoding="utf-8"):
                    # pendência de TI (README, encoding, repositório) não é
                    # assunto de cliente: fica fora
                    if TECNICA.search(l):
                        continue
                    if re.search(r"\b%s\b" % re.escape(codigo), l, re.I):
                        txt = re.sub(r"\[\[[^\]|]*\|?([^\]]*)\]\]", r"\1", l).strip(" -*|\n")
                        if txt:
                            itens.append(txt)
    return itens


# ------------------------------------------------------------------ banco
def ultima_execucao(tabelas):
    """Data da última execução em qualquer tabela do robô (SELECT MAX)."""
    import execucoes
    con = execucoes.conectar() if hasattr(execucoes, "conectar") else None
    if con is None:
        import ambiente
        import pymysql
        h, p, b, u, s = ambiente.exigir("DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASS")
        con = pymysql.connect(host=h, port=int(p), user=u, password=s, database=b,
                              connect_timeout=20)
    try:
        ult = None
        with con.cursor() as cur:
            for t in tabelas:
                if not t.replace("_", "").isalnum():
                    continue
                cur.execute("SELECT MAX(time_exec) FROM `%s`" % t)
                r = cur.fetchone()
                v = (r[0] if isinstance(r, (list, tuple)) else list(r.values())[0]) if r else None
                if v and (ult is None or v > ult):
                    ult = v
        return ult
    finally:
        con.close()


# ------------------------------------------------------------------ regras
def _curto(status, limite=90):
    s = re.sub(r"\s+", " ", status).strip(" .")
    return s if len(s) <= limite else s[:limite].rsplit(" ", 1)[0] + "…"


def redigir(ev):
    """Os blocos dos slides 6, 7 e 8 a partir das evidências.

    Regra de ouro: cada frase aponta para um registro. O que vem de texto
    livre (assunto de commit, solução de chamado) sai com REVISAR para o
    agente reescrever em linguagem de diretoria — o FATO não muda, só a
    redação. O que é contagem ou ausência sai pronto.
    """
    ch = ev["chamados"]
    por = {g: [c for c in ch if c["grupo"] == g] for g in ("sustentacao", "melhoria", "monitoramento")}
    commits = ev["commits"]
    total = ev["total_execucoes"]

    # ---- slide 7, esquerda: o que foi entregue no robô
    entregue = []
    if commits:
        for d, s in commits[:4]:
            s = re.sub(r"^(?:fix|feat|chore|refactor|docs|perf|style)(?:\([^)]*\))?:\s*", "", s, flags=re.I)
            entregue.append("%s**%s** (%s)" % (REVISAR, s[:1].upper() + s[1:], d[8:10] + "/" + d[5:7]))
        if len(commits) > 4:
            entregue.append("%sMais %d ajuste(s) no código no trimestre." % (REVISAR, len(commits) - 4))
    for c in por["melhoria"]:
        entregue.append("%s**%s**: %s" % (REVISAR, c["titulo"], c["solucao"] or c["descricao"]))
    if not entregue:
        desde = ev.get("ultimo_commit")
        entregue.append("**Sem alterações no robô no trimestre**: a automação seguiu "
                        "na versão em produção%s." % (" desde %s" % desde if desde else ""))

    # ---- slide 7, direita (e faixa do slide 6): o que fizemos para evitar falhas
    falhas = []
    if por["sustentacao"]:
        n = len(por["sustentacao"])
        resumo = "; ".join((c["solucao"] or c["titulo"])[:120] for c in por["sustentacao"][:3])
        falhas.append("%s**%d chamado%s de correção** resolvido%s: %s" %
                      (REVISAR, n, "s" if n > 1 else "", "s" if n > 1 else "", resumo))
    else:
        falhas.append("**Nenhum chamado de correção** no trimestre.")
    if ev.get("externo"):
        falhas.append("**%s falhas de sistemas externos** registradas automaticamente, "
                      "sem parar a operação." % _milhar(ev["externo"]))
    if por["monitoramento"]:
        n = len(por["monitoramento"])
        falhas.append("**Acompanhamento de rotina** pelo monitoramento (%d chamado%s)." %
                      (n, "s" if n > 1 else ""))

    # ---- slide 8, esquerda: próximas evoluções
    proximas = []
    # falha do ROBÔ acima de 1% das execuções é a primeira evolução a levar
    for st, n in ev.get("falhas_top", []):
        if total and n / total >= 0.01:
            proximas.append("**Corrigir a causa de “%s”**: %s execuções no trimestre "
                            "(%s%% do total) terminaram em falha do robô." %
                            (_curto(st), _milhar(n), str(round(n * 100 / total, 1)).replace(".", ",")))
    if total == 0:
        ult = ev.get("ultima_execucao")
        proximas.append("**Confirmar a situação do robô**: sem execuções no trimestre%s." %
                        (" (última em %s)" % ult if ult else ""))
    for st, n in ev.get("excecoes_top", []):
        if total and n / total >= 0.05:
            proximas.append("**Reduzir “%s”**: %s casos no trimestre (%d%% do total), "
                            "a avaliar com a equipe do cliente." % (_curto(st), _milhar(n), round(n * 100 / total)))
    for p in ev.get("pendencias", [])[:2]:
        proximas.append("%s%s" % (REVISAR, p))
    if not proximas:
        proximas.append("**Manter a operação estável** e acompanhar o volume do próximo trimestre.")

    return OrderedDict([
        ("entregue", entregue[:5]),
        ("evitar_falhas", falhas[:4]),
        ("faixa", " ".join(re.sub(r"\*\*", "", f).replace(REVISAR, "") for f in falhas[:3])),
        ("proximas", proximas[:3]),
    ])


def relatorio(ev, textos):
    print("chamados do robô no trimestre: %d" % len(ev["chamados"]))
    for c in ev["chamados"]:
        print("  #%s %s  [%s]  %s" % (c["id"], c["abertura"], c["grupo"], c["titulo"][:70]))
        if c["solucao"]:
            print("      solução: %s" % c["solucao"][:140])
    if ev["commits"] is None:
        print("commits: não deu para ler (%s); último commit pelo vault: %s"
              % (ev["origem_commits"], ev.get("ultimo_commit") or "?"))
    else:
        print("commits no trimestre: %d  (%s)" % (len(ev["commits"]), ev["origem_commits"]))
        for d, s in ev["commits"][:8]:
            print("  %s  %s" % (d, s[:90]))
    if ev.get("pendencias"):
        print("pendências no vault: %s" % "; ".join(ev["pendencias"]))
    if ev.get("ultima_execucao"):
        print("última execução no banco: %s" % ev["ultima_execucao"])
    print("\ntextos propostos (slides 6–8):")
    for k, v in textos.items():
        print("  %s:" % k)
        for i in (v if isinstance(v, list) else [v]):
            print("    - %s" % i)


def coletar(chamados_robo, codigos, ini, fim, nota, raizes, tabelas,
            total, externo, excecoes_top, falhas_top=None):
    """Tudo que os slides 6–8 podem afirmar, numa estrutura só.
    chamados_robo já vem do montar.py (chamados_do_robo, na sessão dele)."""
    ev = OrderedDict()
    ev["chamados"] = chamados_robo or []
    repo = (nota or {}).get("repositorio", "")
    ev["commits"], ev["origem_commits"] = commits_do_robo(repo, ini, fim)
    uc = (nota or {}).get("ultimo_commit")
    ev["ultimo_commit"] = "%s/%s/%s" % (uc[8:10], uc[5:7], uc[:4]) if uc and len(uc) >= 10 else None
    if ev["commits"] is None and uc:
        # sem clone: o vault diz o último commit; se for antes do trimestre,
        # é fato que não houve commit no período
        if uc[:7] < ini:
            ev["commits"], ev["origem_commits"] = [], "vault: último commit em %s" % ev["ultimo_commit"]
    ev["pendencias"] = pendencias_do_robo(raizes, codigos[0]) if codigos else []
    ev["total_execucoes"] = total
    ev["externo"] = externo
    ev["excecoes_top"] = excecoes_top
    ev["falhas_top"] = falhas_top or []
    ev["ultima_execucao"] = None
    if total == 0 and tabelas:
        u = ultima_execucao(tabelas)
        ev["ultima_execucao"] = _br(u) if u else None
    return ev


if __name__ == "__main__":
    print(__doc__.split("\n\n")[0].strip())
    print("Use pelo montar.py (que já tem banco, GLPI e Oráculo abertos).")
    sys.exit(0)
