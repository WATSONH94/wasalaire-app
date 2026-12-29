"""Le service des pages (vitrine, SPA) ne doit jamais lire un fichier hors de son dossier."""
import os
import tempfile
from pathlib import Path

os.environ.setdefault("WASALAIRE_DEV", "1")
os.environ.setdefault("WASALAIRE_SECRET", "essai-local-uniquement-0123456789abcdef")

from fastapi import FastAPI
from fastapi.testclient import TestClient

import api_v2

SECRET = "SECRET-ESSAI"


def essayer(spa: bool) -> None:
    with tempfile.TemporaryDirectory() as d:
        racine = Path(d) / "site"
        (racine / "assets").mkdir(parents=True)
        (racine / "index.html").write_text("accueil")
        (racine / "tarifs.html").write_text("tarifs")
        (racine / "assets" / "a.js").write_text("js")
        (Path(d) / "secret.txt").write_text(SECRET)
        (Path(d) / "secret.html").write_text(SECRET)
        (Path(d) / "site-voisin").mkdir()
        (Path(d) / "site-voisin" / "x.txt").write_text(SECRET)
        app = FastAPI()

        @app.get("/{full_path:path}")
        def servir(full_path: str):
            return api_v2._serve_dir(racine, full_path, spa=spa)

        c = TestClient(app)
        for u in ("/%2e%2e/secret.txt", "/..%2fsecret.txt", "/assets/..%2f..%2fsecret.txt",
                  "/%2e%2e/secret", "/..%2fsite-voisin%2fx.txt", f"/{d}/secret.txt",
                  f"/%2f{d}/secret.txt", "/..%5csecret.txt", "/%2fetc%2fpasswd",
                  "/..%2f..%2f..%2f..%2f..%2fproc%2fself%2fenviron", "/a%00b", "/" + "a" * 5000):
            r = c.get(u)
            assert r.status_code in (200, 404), (u[:60], r.status_code)
            assert SECRET not in r.text and "root:" not in r.text and "PATH=" not in r.text, u[:60]
            assert r.status_code == 404 or r.text == "accueil", u[:60]
        assert c.get("/").text == "accueil"
        assert c.get("/tarifs.html").text == "tarifs"
        assert c.get("/assets/a.js").text == "js"
        assert c.get("/assets/absent.js").status_code == 404
        if not spa:
            assert c.get("/tarifs").text == "tarifs"


if __name__ == "__main__":
    for spa in (False, True):
        essayer(spa)
    print("OK : aucun fichier hors du dossier servi, pages normales intactes")
