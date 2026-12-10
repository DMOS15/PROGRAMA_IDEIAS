#!/usr/bin/env python3
"""Atualiza o Programa de Ideias direto do DMOS (4industry), sem Excel.

Como funciona:
  1. Abre uma janela do navegador (Edge/Chrome) com um perfil só deste programa.
  2. Você faz o login do DMOS NESSA janela (senha e código você mesmo digita).
     Nenhuma senha é lida, gravada ou enviada por este script.
  3. Com a sua sessão, o script lê as ideias pela API do próprio 4industry.
  4. A página Administração (depois do PIN) chama este programa em
     http://127.0.0.1:8765 e recebe os dados prontos para publicar.

Uso:
  python dmos_atualizar.py                 # deixa o programa aberto para a Administração
  python dmos_atualizar.py --arquivo x.json  # gera um JSON e sai (usa dados/ideias.json como base)
  python dmos_atualizar.py --teste           # roda sem navegador, com dados de exemplo
"""
import argparse
import json
import os
import queue
import re
import sys
import threading
import unicodedata
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

VERSAO = "2026.12.10"  # suba junto com VERSAO_AUTOMACAO em admin.js quando mudar o programa
INSTANCIA = os.environ.get("DMOS_URL", "https://jde.4industry.io").rstrip("/")
PLANTA = os.environ.get("DMOS_PLANTA", "Piumhi")
DATA_INICIO = os.environ.get("DMOS_DATA_INICIO", "2024-08-02")  # início do programa
CATEGORIAS = ("Pequena mudança local", "Grande mudança local")
PORTA = int(os.environ.get("DMOS_PORTA", "8765"))
PERFIL = Path(os.environ.get("DMOS_PERFIL", Path.home() / ".programa-ideias-dmos" / "perfil"))
ORIGENS = {
    "https://programaideias.vercel.app",
    "https://dmos15.github.io",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
}
ORIGENS |= {o.strip().rstrip("/") for o in os.environ.get("DMOS_ORIGENS", "").split(",") if o.strip()}
CADASTRO_URL = os.environ.get(
    "SHECARD_URL", "https://raw.githubusercontent.com/DMOS15/treinamentos-colaboradores/main/dados.json"
)
CAMPOS = (
    "number,short_description,description,state,opened_by,category,sub_category,"
    "sys_created_on,work_area,sys_updated_on,assigned_to,assignment_group,closed_at,close_notes"
)


# ---------------------------------------------------------------- dados
def norm(texto):
    texto = unicodedata.normalize("NFD", str(texto or ""))
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", texto).strip().lower()


def limpar(texto):
    return re.sub(r"\s+", " ", str(texto or "")).strip()


def data_iso(texto):
    """'02-08-2024 09:53:28' -> '2024-08-02'."""
    m = re.match(r"(\d{2})-(\d{2})-(\d{4})", str(texto or ""))
    return f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else ""



# ---------------------------------------------------------------- cadastro (SHECard)
def baixar_shecard():
    """Lista de colaboradores ativos do portal SHECard (um item por colaborador)."""
    import urllib.request

    req = urllib.request.Request(CADASTRO_URL, headers={"User-Agent": "dmos-atualizar"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        linhas = json.loads(resp.read().decode("utf-8"))
    pessoas = {}
    for linha in linhas:
        pessoas.setdefault(str(linha.get("IDFIXO")), linha)
    return list(pessoas.values())


def _tokens(nome):
    return norm(re.sub(r"[^\w\s]", " ", str(nome or ""))).split()


def _parecido(a, b):
    from difflib import SequenceMatcher

    return a == b or SequenceMatcher(None, a, b).ratio() >= 0.85


def achar_no_cadastro(pessoa, candidatos):
    """Liga o nome curto do SHECard ao nome completo do CADASTRO."""
    tk = _tokens(pessoa.get("COLABORADOR_EXIBICAO"))
    if not tk:
        return None
    nivel1 = [c for c in candidatos if set(tk) <= set(_tokens(c["nome"]))]
    if not nivel1:  # nome com pequena diferença de grafia: primeiro e último nome parecidos
        nivel1 = [
            c for c in candidatos
            if _tokens(c["nome"]) and _parecido(tk[0], _tokens(c["nome"])[0]) and _parecido(tk[-1], _tokens(c["nome"])[-1])
        ]
    if len(nivel1) > 1:
        area = norm(pessoa.get("AREA"))
        refinado = [c for c in nivel1 if norm(c.get("area")) == area and norm(c.get("funcao")) == norm(pessoa.get("CARGO"))]
        if not refinado:
            refinado = [c for c in nivel1 if norm(c.get("area")) == area]
        nivel1 = refinado
    return nivel1[0] if len(nivel1) == 1 else None


def montar_cadastro(pessoas, cadastro_atual):
    """CADASTRO = quem está ativo no SHECard. Mantém nome completo e turno do que já existe."""
    livres = list(cadastro_atual)
    novo, avisos, novos = [], [], []
    for pessoa in pessoas:
        antigo = achar_no_cadastro(pessoa, livres)
        if antigo:
            livres.remove(antigo)
        base = dict(antigo) if antigo else {"nome": limpar(pessoa.get("COLABORADOR_EXIBICAO")).upper(), "turno": "", "turnoComp": ""}
        base.update({
            "status": "ATIVO",
            "coordenador": limpar(pessoa.get("COORDENADOR")) or base.get("coordenador", ""),
            "funcao": limpar(pessoa.get("CARGO")) or base.get("funcao", ""),
            "area": limpar(pessoa.get("AREA")) or base.get("area", ""),
        })
        if not antigo:
            novos.append(base["nome"])
        novo.append(base)
    if novos:
        avisos.append(
            f"{len(novos)} colaborador(es) novo(s) vindos do SHECard (turno em branco): {', '.join(novos[:5])}"
            + ("..." if len(novos) > 5 else "")
            + ". Para ligar as ideias deles, o nome precisa estar igual na BASE DMOS."
        )
    if livres:
        avisos.append(f"{len(livres)} pessoa(s) do CADASTRO anterior não estão mais ativas no SHECard e saíram da lista.")
    return novo, avisos


def montar_dados(registros, atual, pessoas=None):
    """Converte os registros do DMOS no mesmo formato que o upload do Excel gera.

    Mantém cadastro, baseDmos e reconhecidas do que já está publicado: essas
    informações são mantidas à mão no Excel e não existem no DMOS.
    """
    tipo_por_nome = {}
    for pessoa in atual.get("baseDmos", []):
        tipo_por_nome.setdefault(norm(pessoa.get("baseDmos")), pessoa.get("tipo") or "")
    motivo_antigo = {c.get("numero"): c.get("motivo", "") for c in atual.get("canceladas", []) if c.get("motivo")}

    ideias, canceladas, vistos = [], [], set()
    for r in registros:
        numero = limpar(r.get("number"))
        if not numero or numero in vistos:
            continue
        if limpar(r.get("category")) not in CATEGORIAS:
            continue
        if data_iso(r.get("sys_created_on")) < DATA_INICIO:
            continue
        vistos.add(numero)
        enviado = limpar(r.get("opened_by"))
        grupo = tipo_por_nome.get(norm(enviado)) or "Não encontrado"
        status = limpar(r.get("state"))
        ideia = {
            "numero": numero,
            "descricaoCurta": limpar(r.get("short_description")),
            "descricao": str(r.get("description") or "").strip(),
            "status": status,
            "enviadoPor": enviado,
            "categoria": limpar(r.get("category")),
            "subcategoria": limpar(r.get("sub_category")),
            "criada": limpar(r.get("sys_created_on")),
            "areaTrabalho": limpar(r.get("work_area")),
            "atualizado": limpar(r.get("sys_updated_on")),
            "atribuidoA": limpar(r.get("assigned_to")),
            "grupoAtribuicao": limpar(r.get("assignment_group")),
            "fechado": limpar(r.get("closed_at")),
            "grupo": grupo,
            "autor": enviado,
        }
        if norm(status) == "cancelado":
            # Motivo = "Notas fechadas" do DMOS; se estiver vazio, usa o que já estava na planilha.
            motivo = limpar(r.get("close_notes")) or motivo_antigo.get(numero, "")
            ideia["motivoCancelamento"] = motivo
            canceladas.append({"numero": numero, "motivo": motivo})
        ideias.append(ideia)

    cadastro, avisos = atual.get("cadastro", []), []
    if pessoas and len(pessoas) >= 50:
        cadastro, avisos = montar_cadastro(pessoas, cadastro)
    else:
        avisos.append("Não consegui ler o cadastro no SHECard; mantive o CADASTRO que já estava publicado.")

    return {
        "avisos": avisos,
        "metadata": {
            "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            "version": "1.0.0",
            "updateReason": "Atualização direta do DMOS",
            "updatedBy": "Script DMOS",
        },
        "cadastro": cadastro,
        "baseDmos": atual.get("baseDmos", []),
        "ideias": ideias,
        "canceladas": canceladas,
        "reconhecidas": atual.get("reconhecidas") or {"trimestre": [], "semestre": []},
    }


# ---------------------------------------------------------------- DMOS
class LoginNecessario(Exception):
    pass


class SessaoDmos:
    """Navegador com perfil próprio. A senha é digitada só por você, na janela."""

    def __init__(self):
        from playwright.sync_api import sync_playwright

        self._pw = sync_playwright().start()
        PERFIL.mkdir(parents=True, exist_ok=True)
        ultimo = None
        for canal in (os.environ.get("DMOS_NAVEGADOR") or "msedge", "chrome", None):
            try:
                opcoes = {"channel": canal} if canal else {}
                self.ctx = self._pw.chromium.launch_persistent_context(
                    str(PERFIL), headless=False, viewport={"width": 1100, "height": 800}, **opcoes
                )
                break
            except Exception as erro:  # navegador não instalado: tenta o próximo
                ultimo = erro
        else:
            raise RuntimeError(f"Não consegui abrir Edge nem Chrome: {ultimo}")
        self.page = self.ctx.pages[0] if self.ctx.pages else self.ctx.new_page()

    def logado(self):
        # sessão com a janela aberta e usuário identificado no DMOS
        try:
            if not self.page.url.startswith(INSTANCIA):
                return False
            return bool(self.page.evaluate("() => !!window.g_ck && !!window.g_user && window.g_user.userID !== 'guest'"))
        except Exception:
            return False

    def abrir(self):
        self.page.goto(f"{INSTANCIA}/x/ap4/oe", wait_until="domcontentloaded")

    def entrar(self, id_usuario, senha=None, espera=45):
        """Entra no DMOS. Com senha: formulário de ID e senha. Sem senha: SSO da JDE só com o ID
        (funciona se este navegador já estiver na conta oficial). A senha só existe em memória."""
        id_usuario = (id_usuario or "").strip()
        if senha:
            self.page.goto(f"{INSTANCIA}/login.do", wait_until="domcontentloaded")
            self.page.fill("#user_name", id_usuario)
            self.page.fill("#user_password", senha)
            self.page.click("#sysverb_login")
        else:
            self.page.goto(f"{INSTANCIA}/login_locate_sso.do", wait_until="domcontentloaded")
            self.page.fill("#sso_selector_id", id_usuario)
            self.page.click("button[type=submit]")
        for _ in range(espera):
            self.page.wait_for_timeout(1000)
            if self.logado():
                return
        self.page.bring_to_front()
        if senha:
            raise LoginNecessario(
                "O DMOS não aceitou o ID e a senha, ou pediu mais uma etapa (código/aprovação). "
                "Veja a janela do DMOS, conclua o login nela e clique de novo."
            )
        raise LoginNecessario(
            "O login pelo ID não terminou sozinho (este navegador pode não estar na conta oficial ou o DMOS "
            "pediu mais uma etapa). Conclua o login na janela do DMOS e clique de novo, ou informe ID e senha."
        )

    def buscar(self):
        if not self.logado():
            self.abrir()
            self.page.wait_for_timeout(4000)
            if not self.logado():
                self.page.bring_to_front()
                raise LoginNecessario(
                    "Você não está logado no DMOS. Informe seu ID (e a senha, se não estiver na conta oficial) "
                    "ou entre na janela do DMOS e clique de novo."
                )
        js = """
        async ({planta, campos}) => {
          const H = {headers: {Accept: 'application/json', 'X-UserToken': window.g_ck}, credentials: 'include'};
          const q = `location.name=${planta}^ORDERBYnumber`;
          let todos = [], off = 0, total = null;
          for (;;) {
            const url = '/api/now/table/x_ap4_scm_ci_idea?sysparm_limit=500&sysparm_offset=' + off +
              '&sysparm_display_value=true&sysparm_exclude_reference_link=true&sysparm_fields=' + campos +
              '&sysparm_query=' + encodeURIComponent(q);
            const r = await fetch(url, H);
            if (!r.ok) throw new Error('DMOS respondeu HTTP ' + r.status);
            if (total === null) total = Number(r.headers.get('X-Total-Count') || 0);
            const j = await r.json();
            const lote = j.result || [];
            todos = todos.concat(lote);
            if (lote.length < 500) break;
            off += 500;
          }
          return {total, todos};
        }
        """
        res = self.page.evaluate(js, {"planta": PLANTA, "campos": CAMPOS})
        if res["total"] and len(res["todos"]) < res["total"]:
            raise RuntimeError(f"Leitura incompleta do DMOS ({len(res['todos'])} de {res['total']}).")
        return res["todos"]

    def fechar(self):
        try:
            self.ctx.close()
            self._pw.stop()
        except Exception:
            pass


# ---------------------------------------------------------------- ponte local
def criar_servidor(fila):
    class Manipulador(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def _cors(self):
            origem = (self.headers.get("Origin") or "").rstrip("/")
            if origem in ORIGENS:
                self.send_header("Access-Control-Allow-Origin", origem)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Headers", "Content-Type")
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Private-Network", "true")
                return True
            return False

        def _json(self, codigo, corpo):
            dados = json.dumps(corpo, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(dados)))
            self.end_headers()
            self.wfile.write(dados)

        def do_OPTIONS(self):
            self.send_response(204 if self._cors() else 403)
            self.end_headers()

        def do_GET(self):
            origem = (self.headers.get("Origin") or "").rstrip("/")
            if origem and origem not in ORIGENS:
                return self._json(403, {"error": "Origem não autorizada."})
            if self.path.split("?")[0] == "/status":
                return self._json(200, {"ok": True, "programa": "dmos_atualizar", "versao": VERSAO, "planta": PLANTA})
            self._json(404, {"error": "Não encontrado."})

        def do_POST(self):
            origem = (self.headers.get("Origin") or "").rstrip("/")
            if origem not in ORIGENS:
                return self._json(403, {"error": "Origem não autorizada."})
            if self.path.split("?")[0] != "/atualizar":
                return self._json(404, {"error": "Não encontrado."})
            try:
                tamanho = int(self.headers.get("Content-Length") or 0)
                atual = json.loads(self.rfile.read(tamanho) or b"{}")
            except Exception:
                return self._json(400, {"error": "Dados atuais inválidos."})
            resposta = queue.Queue()
            fila.put((atual, resposta))
            codigo, corpo = resposta.get()
            self._json(codigo, corpo)

    return ThreadingHTTPServer(("127.0.0.1", PORTA), Manipulador)


def executar(sessao, atual):
    """Roda uma atualização. Devolve (http, corpo). ID/senha, se vierem, são usados e descartados."""
    id_usuario = atual.pop("id", None)
    senha = atual.pop("senha", None)
    try:
        if id_usuario and hasattr(sessao, "entrar") and not sessao.logado():
            sessao.entrar(id_usuario, senha or None)
        registros = sessao.buscar()
        avisos = []
        try:
            pessoas = baixar_shecard()
        except Exception as erro:
            pessoas = None
            avisos.append(f"SHECard indisponível ({erro}).")
        dados = montar_dados(registros, atual, pessoas)
        dados["avisos"] = avisos + dados["avisos"]
        if not dados["ideias"]:
            return 502, {"error": "O DMOS não devolveu nenhuma ideia da planta. Nada foi alterado."}
        return 200, dados
    except LoginNecessario as erro:
        return 401, {"error": str(erro), "login": True}
    except Exception as erro:
        return 500, {"error": f"Falha ao ler o DMOS: {erro}"}
    finally:
        senha = None  # descarta a senha da memória deste programa


def dados_atuais_local():
    caminho = Path(__file__).resolve().parent.parent / "dados" / "ideias.json"
    return json.loads(caminho.read_text(encoding="utf-8")) if caminho.exists() else {}


class SessaoTeste:
    """Sem navegador: devolve 2 ideias de exemplo (para testar a ponte)."""

    def buscar(self):
        return [
            {"number": "FB0999001", "short_description": "Exemplo", "description": "Teste", "state": "Cancelado",
             "opened_by": "Fulano", "category": "Pequena mudança local", "sub_category": "Product",
             "sys_created_on": "01-12-2026 10:00:00", "work_area": "04. LINHA 04", "sys_updated_on": "02-12-2026 10:00:00",
             "assigned_to": "", "assignment_group": "APROVADORES DE IDEIAS", "closed_at": "02-12-2026 10:00:00",
             "close_notes": "Já existe projeto."},
        ]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--arquivo", help="gera o JSON neste arquivo e sai")
    ap.add_argument("--teste", action="store_true", help="usa dados de exemplo, sem navegador")
    args = ap.parse_args()

    servidor = None
    if not args.arquivo:
        try:  # liga a ponte antes do navegador: se a porta estiver ocupada, o programa já está aberto
            fila = queue.Queue()
            servidor = criar_servidor(fila)
        except OSError:
            sys.exit(f"O programa Atualizar DMOS já está aberto em outra janela (porta {PORTA}). Use aquela janela.")
    print(f"Atualizar DMOS {VERSAO} - abrindo o navegador...")
    sessao = SessaoTeste() if args.teste else SessaoDmos()
    try:
        if not args.teste:
            sessao.abrir()
        if args.arquivo:
            if not args.teste and not sessao.logado():
                print("Entre no DMOS na janela que abriu (a senha só você digita)...")
                for _ in range(300):
                    if sessao.logado():
                        break
                    sessao.page.wait_for_timeout(1000)
            codigo, corpo = executar(sessao, dados_atuais_local())
            if codigo != 200:
                sys.exit(corpo["error"])
            Path(args.arquivo).write_text(json.dumps(corpo, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{len(corpo['ideias'])} ideias gravadas em {args.arquivo}")
            return
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        print("Pronto. Deixe esta janela aberta e use o botão \"Atualizar pelo DMOS\" em")
        print("https://programaideias.vercel.app/admin.html (depois do PIN). Para sair, feche esta janela.")
        while True:  # o navegador só pode ser usado por esta thread
            atual, resposta = fila.get()
            resposta.put(executar(sessao, atual))
    except KeyboardInterrupt:
        pass
    finally:
        if not args.teste:
            sessao.fechar()


if __name__ == "__main__":
    main()
