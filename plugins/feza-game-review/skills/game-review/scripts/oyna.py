"""Adım dosyasını Unity'de oynatır. Aynı projede tek Unity çalışabildiği için sırasını bekler.

Kullanım (proje klasöründen):
  python -X utf8 oyna.py --method MyGame.EditorTools.ReviewWalk.Run Builds/inceleme/<ad>/adim1.json
  python -X utf8 oyna.py --is MyGame.EditorTools.BalanceReport.Batch -quit -runs 10

Ortam değişkenleri:
  UNITY_EXE            Unity çalıştırılabilir dosyası (yoksa Unity Hub yollarında aranır)
  GAME_REVIEW_METHOD   Varsayılan adım oynatıcı editör metodu (--method verilmezse)
  GAME_REVIEW_OUT      Çıktı ve kilit klasörü kökü (varsayılan: Builds/inceleme)
  GAME_REVIEW_TIMEOUT  Tek Unity çalışması için saniye üst sınırı (varsayılan: 520)
"""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


def unity_bul() -> str | None:
    """UNITY_EXE veya standart Unity Hub kurulum dizinlerinden Unity editörünü bulur."""
    env = os.environ.get("UNITY_EXE")
    if env:
        return env if Path(env).is_file() else None
    adaylar: list[Path] = []
    if sys.platform.startswith("win"):
        adaylar += sorted(Path(r"C:\Program Files\Unity\Hub\Editor").glob("*/Editor/Unity.exe"), reverse=True)
    elif sys.platform == "darwin":
        adaylar += sorted(Path("/Applications/Unity/Hub/Editor").glob("*/Unity.app/Contents/MacOS/Unity"), reverse=True)
    else:
        adaylar += sorted((Path.home() / "Unity/Hub/Editor").glob("*/Editor/Unity"), reverse=True)
    for p in adaylar:
        if p.is_file():
            return str(p)
    return shutil.which("Unity") or shutil.which("unity")


def kilit_al(kilit: Path, sira: Path, sure: int) -> None:
    """Gelen sırasıyla girer. Bekleyen kendi biletini tazeler, 30 saniye tazelenmeyen bilet düşer."""
    sira.mkdir(parents=True, exist_ok=True)
    bilet = sira / f"{time.time_ns()}-{os.getpid()}"
    bilet.touch()
    bas = time.time()
    try:
        while time.time() - bas < 1800:
            bilet.touch()
            onde = []
            for b in sira.iterdir():
                try:
                    if time.time() - b.stat().st_mtime > 30:
                        b.unlink(missing_ok=True)
                    elif b.name < bilet.name:
                        onde.append(b)
                except FileNotFoundError:
                    pass
            if not onde:
                try:
                    with open(kilit, "x", encoding="utf-8") as f:
                        f.write(str(os.getpid()))
                    return
                except FileExistsError:
                    try:
                        if time.time() - kilit.stat().st_mtime > sure + 60:  # sahibi ölmüş
                            kilit.unlink(missing_ok=True)
                    except FileNotFoundError:
                        pass
            time.sleep(1)
    finally:
        bilet.unlink(missing_ok=True)
    print("HATA: Unity 30 dakikadır meşgul, sonra yeniden dene.", file=sys.stderr)
    sys.exit(2)


def main(argv: list[str]) -> int:
    if len(argv) < 2 or argv[1] in ("-h", "--help"):
        print(__doc__.strip())
        return 0 if len(argv) >= 2 else 2

    out_root = Path(os.environ.get("GAME_REVIEW_OUT", "Builds/inceleme"))
    method_flag = os.environ.get("GAME_REVIEW_METHOD", "")
    sure = int(os.environ.get("GAME_REVIEW_TIMEOUT", "520"))

    args = list(argv[1:])
    while args:
        if args[0] == "--out-root" and len(args) >= 2:
            out_root = Path(args[1])
            args = args[2:]
        elif args[0] == "--method" and len(args) >= 2:
            method_flag = args[1]
            args = args[2:]
        else:
            break

    if not args:
        print("HATA: adım dosyası ya da --is <Metot> belirtilmedi.", file=sys.stderr)
        return 2

    is_ = args[0] == "--is"
    adim: Path | None = None
    step_data: dict | None = None
    if is_:
        if len(args) < 2:
            print("HATA: --is bayrağından sonra sınıf.metot adı gerekir.", file=sys.stderr)
            return 2
        metot = args[1]
        ek = args[2:]
        parca = metot.split(".")
        kayit_ad = parca[-2] if len(parca) >= 2 else parca[-1]
        kayit = out_root / f"{kayit_ad}.log"
    else:
        adim = Path(args[0])
        if not adim.is_file():
            print(f"HATA: adım dosyası bulunamadı: {adim}", file=sys.stderr)
            return 2
        try:
            step_data = json.loads(adim.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            print(f"HATA: adım dosyası geçerli JSON değil ({exc})", file=sys.stderr)
            return 2
        metot = method_flag or step_data.get("method", "")
        if not metot:
            print(
                "HATA: adım oynatıcı metodu belirtilmedi. --method <Sınıf.Metot>, GAME_REVIEW_METHOD "
                "ortam değişkeni ya da adım JSON içinde \"method\" alanı verin.",
                file=sys.stderr,
            )
            return 2
        ek = ["-reviewSteps", str(adim), *args[1:]]
        kayit = adim.with_suffix(".log")

    unity = unity_bul()
    if not unity:
        print("HATA: Unity editörü bulunamadı. UNITY_EXE ortam değişkeniyle tam yolu verin.", file=sys.stderr)
        return 2

    kilit = out_root / ".unity-kilit"
    sira = out_root / ".sira"
    kayit.parent.mkdir(parents=True, exist_ok=True)
    kilit_al(kilit, sira, sure)
    try:
        try:
            kod: int | str = subprocess.run(
                [unity, "-batchmode", "-projectPath", ".", "-executeMethod", metot, *ek, "-logFile", str(kayit)],
                timeout=sure,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            ).returncode
        except subprocess.TimeoutExpired:
            kod = "süre doldu"
    finally:
        kilit.unlink(missing_ok=True)

    print("çıkış", kod, "günlük", kayit)
    if kayit.is_file():
        satirlar = kayit.read_text(encoding="utf-8", errors="replace").splitlines()
        for line in sorted({s.strip() for s in satirlar if "error CS" in s or s.startswith("INCELEME")}):
            print(line[:300])

    if not is_ and adim is not None and step_data is not None:
        c = out_root / step_data["output"] / f"cekim-{adim.stem}.json"
        if not c.is_file():
            print(f"HATA: çekim raporu oluşmadı: {c}", file=sys.stderr)
            return 2
        r = json.loads(c.read_text(encoding="utf-8")).get("steps", [])
        print(f"{len(r)}/{len(step_data.get('steps', []))} adım")
        sorun_var = False
        for x in r:
            if x.get("problem"):
                sorun_var = True
                print("SORUN", x.get("step"), x.get("op"), x.get("problem"))
        return 1 if sorun_var or kod != 0 else 0

    return 0 if kod == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
