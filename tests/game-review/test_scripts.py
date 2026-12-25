"""Unit and smoke tests for the feza-game-review skill scripts."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / "plugins" / "feza-game-review" / "skills" / "game-review" / "scripts"


def run_py(script: str, *args: str, env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    merged_env = os.environ.copy()
    merged_env["PYTHONDONTWRITEBYTECODE"] = "1"
    if env:
        merged_env.update(env)
    return subprocess.run(
        [sys.executable, "-X", "utf8", str(SCRIPTS / script), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        env=merged_env,
    )


def make_png(path: Path, color: tuple[int, int, int], size: tuple[int, int] = (320, 180)) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", size, color).save(path, "PNG")


class GameReviewScriptsTest(unittest.TestCase):
    def test_merge_and_report_end_to_end(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "tur1"
            g1 = root / "ayar"
            g2 = root / "hareket"
            make_png(g1 / "panel.png", (30, 80, 120))
            for i in range(3):
                make_png(g2 / f"tur_{i:02}.png", (40 + i * 40, 90, 70))

            (g1 / "bulgular.json").write_text(
                json.dumps(
                    {
                        "oyun": "Demo <Game>",
                        "kapsam": "Ayarlar",
                        "tarih": "2026-10-17",
                        "surum": "abc1234",
                        "sonuc": "Tek satır özet.",
                        "nasil": "Test koşumu.",
                        "bulgular": [
                            {
                                "id": "ortak-id",
                                "baslik": "Onay istemeden kaynak harcanıyor",
                                "grup": "yapabildikleri",
                                "denetim": 4,
                                "karar": "duzelt",
                                "onem": 3,
                                "is": "S",
                                "ne_oluyor": "Tek tıkla 500 birim düşüyor.",
                                "neden_sorun": "Kaza geri alınamıyor.",
                                "oneri": "Onay veya geri alma ekle.",
                                "tersi": "Hızlı oynayanı yavaşlatabilir; küçük onay yeterli.",
                                "guven": "emin",
                                "kurallar": [{"kod": "H5", "ad": "Hatayı önle"}],
                                "adimlar": ["Paneli aç", "Düğmeye bas"],
                                "kanit": [{"yer": "src/Shop.cs:42", "not": "Doğrudan harcıyor"}],
                                "fotolar": [
                                    {
                                        "dosya": "panel.png",
                                        "aciklama": "Onaysız düğme",
                                        "alt": "Mağaza paneli ekran görüntüsü",
                                        "isaret": [20, 20, 40, 30],
                                        "kirp": [10, 10, 80, 80],
                                    }
                                ],
                                "tablolar": [
                                    {
                                        "baslik": "Seçenek karşılaştırması",
                                        "sutunlar": ["Seçenek", "Bedel"],
                                        "satirlar": [["Al", "$500"], ["Vazgeç", "$0"]],
                                        "vurgu": [0],
                                        "kaynak": "src/Shop.cs:42",
                                    }
                                ],
                            }
                        ],
                        "iyi": [{"baslik": "Kısayollar tutarlı", "neden": "Her ekranda aynı."}],
                        "sor": [{"dene": "10 dakika oyna", "bak": "Tempo dengeli mi"}],
                        "envanter": [
                            {
                                "yer": "Mağaza",
                                "kontrol": "Buy",
                                "olcek": "tek parça",
                                "degistirdigi": "Kasa ve envanter",
                                "sonuc": "bulgu",
                                "bulgu": "ortak-id",
                            }
                        ],
                        "bakilmadi": ["Ses miksajı kulaklıkla test edilmedi."],
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            (g2 / "bulgular.json").write_text(
                json.dumps(
                    {
                        "oyun": "Demo <Game>",
                        "kapsam": "Canlılık",
                        "tarih": "2026-10-17",
                        "surum": "abc1234",
                        "sonuc": "Hareket özeti.",
                        "nasil": "Film serisi.",
                        "bulgular": [
                            {
                                "id": "ortak-id",
                                "baslik": "Karakter etkileşim sırasında kıpırdamıyor",
                                "grup": "canlilik",
                                "denetim": 41,
                                "karar": "derinlestir",
                                "onem": 2,
                                "is": "M",
                                "ne_oluyor": "Üç karede poz sabit.",
                                "neden_sorun": "Dünya cansız görünüyor.",
                                "oneri": "Basit bir el hareketi ekle.",
                                "guven": "emin",
                                "kurallar": [{"kod": "B7", "ad": "Sonradan karşılık"}],
                                "kanit": [{"yer": "src/Anim.cs:18", "not": "Sabit poz"}],
                                "filmler": [
                                    {
                                        "kareler": "tur",
                                        "adet": 3,
                                        "aralik": 0.5,
                                        "aciklama": "Üç kare boyunca poz aynı",
                                        "alt": "Üç karelik animasyon şeridi",
                                    }
                                ],
                                "grafikler": [
                                    {
                                        "baslik": "Dekor ve ziyaretçi ilişkisi",
                                        "x": "Dekor",
                                        "y": "Ziyaretçi",
                                        "seriler": [{"ad": "Seviye 1", "noktalar": [[0, 10], [5, 20]]}],
                                        "isaret": {"x": 5, "ad": "Tavan"},
                                        "kaynak": "src/Balance.cs:12",
                                    }
                                ],
                            }
                        ],
                        "iyi": [],
                        "sor": [],
                        "envanter": [],
                        "bakilmadi": [],
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            merge = run_py("birlestir.py", str(root))
            self.assertEqual(merge.returncode, 0, merge.stderr)
            merged_path = root / "bulgular.json"
            self.assertTrue(merged_path.is_file())
            merged = json.loads(merged_path.read_text(encoding="utf-8"))
            self.assertEqual(len(merged["bulgular"]), 2)
            ids = [b["id"] for b in merged["bulgular"]]
            self.assertEqual(ids, ["ortak-id", "hareket-ortak-id"])
            self.assertEqual(merged["bulgular"][0]["fotolar"][0]["dosya"], "ayar/panel.png")
            self.assertEqual(merged["bulgular"][1]["filmler"][0]["kareler"], "hareket/tur")

            merged["sonuc"] = "İki grup birleştirildi."
            merged["nasil"] = "Sentetik test koşumu."
            merged_path.write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")

            report = run_py("rapor.py", str(merged_path))
            self.assertEqual(report.returncode, 0, report.stderr)
            html_path = root / "index.html"
            self.assertTrue(html_path.is_file())
            content = html_path.read_text(encoding="utf-8")
            self.assertIn("<!DOCTYPE html>", content)
            self.assertIn("Demo &lt;Game&gt;, tam oyun incelemesi", content)
            self.assertIn("data:image/webp;base64,", content)
            self.assertIn('id="grup"', content)
            self.assertIn('class="vurgu"', content)
            self.assertIn("Önce bunlar", content)
            self.assertIn("Asistana yapıştır.", content)

    def test_rapor_rejects_finding_without_evidence(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "bulgular.json"
            bad.write_text(
                json.dumps(
                    {
                        "oyun": "Demo",
                        "kapsam": "Ayarlar",
                        "tarih": "2026-10-17",
                        "surum": "abc1234",
                        "sonuc": "Özet.",
                        "nasil": "Test.",
                        "bulgular": [
                            {
                                "id": "eksik",
                                "baslik": "Kanıtsız bulgu",
                                "grup": "yapabildikleri",
                                "karar": "duzelt",
                                "onem": 2,
                                "is": "S",
                                "ne_oluyor": "A",
                                "neden_sorun": "B",
                                "oneri": "C",
                                "kurallar": [{"kod": "H1", "ad": "Durum"}],
                                "kanit": [],
                            }
                        ],
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )
            res = run_py("rapor.py", str(bad))
            self.assertEqual(res.returncode, 1)

    def test_help_and_oyna_error_codes(self) -> None:
        for script in ("birlestir.py", "rapor.py", "oyna.py"):
            res = run_py(script, "--help")
            self.assertEqual(res.returncode, 0, f"{script} --help failed: {res.stderr}")

        with tempfile.TemporaryDirectory() as tmp:
            step = Path(tmp) / "adim1.json"
            step.write_text(json.dumps({"output": "t", "steps": []}), encoding="utf-8")
            no_method = run_py("oyna.py", str(step), env={"GAME_REVIEW_METHOD": ""})
            self.assertEqual(no_method.returncode, 2)

            no_unity = run_py(
                "oyna.py",
                "--method",
                "Demo.ReviewWalk.Run",
                str(step),
                env={"UNITY_EXE": str(Path(tmp) / "missing-unity.exe")},
            )
            self.assertEqual(no_unity.returncode, 2)


if __name__ == "__main__":
    unittest.main()
