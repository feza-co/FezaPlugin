"""Grup klasörlerindeki bulgular.json dosyalarını tek dosyada toplar.

python -X utf8 birlestir.py Builds/inceleme/full insa=Builds/inceleme/insa
Klasörün altındaki her <grup>/bulgular.json alınır. ad=klasör ile dışarıdan inceleme eklenir (grubu yoksa "yapabildikleri" olur).
Sonuç <klasör>/bulgular.json; süzgeçler (doğrulama, kök neden, sıra) bunun üstünde uygulanır.
"""
import json
import os
import sys
from pathlib import Path


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[1] in ("-h", "--help"):
        print(__doc__.strip())
        return 0 if len(argv) >= 2 else 2

    kok = Path(argv[1])
    if not kok.is_dir():
        print(f"HATA: klasör bulunamadı: {kok}", file=sys.stderr)
        return 2

    kaynak = {p.parent.name: p.parent for p in sorted(kok.glob("*/bulgular.json"))}
    for arg in argv[2:]:
        if "=" not in arg:
            print(f"HATA: ad=klasör biçimi bekleniyor: {arg}", file=sys.stderr)
            return 2
        ad, yol_str = arg.split("=", 1)
        kaynak[ad] = Path(yol_str)

    if not kaynak:
        print(f"HATA: {kok} altında hiç bulgular.json bulunamadı", file=sys.stderr)
        return 2

    son = {
        "oyun": "",
        "kapsam": "Tam oyun",
        "tarih": "",
        "surum": "",
        "sonuc": "",
        "nasil": "",
        "bulgular": [],
        "iyi": [],
        "sor": [],
        "envanter": [],
        "bakilmadi": [],
    }
    for ad, kl in kaynak.items():
        dosya = kl / "bulgular.json"
        if not dosya.is_file():
            print(f"HATA: dosya bulunamadı: {dosya}", file=sys.stderr)
            return 2
        v = json.loads(dosya.read_text(encoding="utf-8"))
        yol = os.path.relpath(kl, kok).replace("\\", "/") + "/"
        for k in ("oyun", "tarih", "surum"):
            son[k] = son.get(k) or v.get(k, "")
        for b in v.get("bulgular", []):
            b.setdefault("grup", "yapabildikleri")
            b["kaynak"] = ad
            for f in b.get("fotolar", []):
                f["dosya"] = yol + f["dosya"]
            for f in b.get("filmler", []):
                f["kareler"] = yol + f["kareler"]
            if any(x["id"] == b["id"] for x in son["bulgular"]):
                b["id"] = f'{ad}-{b["id"]}'
            son["bulgular"].append(b)
        for k in ("iyi", "sor", "envanter", "bakilmadi"):
            son[k] += v.get(k, [])
        print(ad, len(v.get("bulgular", [])), "bulgu", len(v.get("envanter", [])), "döküm")

    (kok / "bulgular.json").write_text(json.dumps(son, ensure_ascii=False, indent=1), encoding="utf-8")
    print("toplam", len(son["bulgular"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
