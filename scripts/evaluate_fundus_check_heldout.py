"""Run the unchanged FundusCheck over a seeded random sample of held-out labelled fundus photos.

The photos must be in the held-out DR test split (incoming/dr_v2/test_predictions.csv) and must not have
been used to tune FundusCheck (the tuning set is incoming/dr_v2/parity). Images are matched to the split
by photo id: "<id>-600.jpg" (or "<id>-600-ALL.jpg" and similar) in the CSV matches "<id>.png" in the image folder.

Usage (repo root):
    .venv\\Scripts\\python scripts\\evaluate_fundus_check_heldout.py --images <folder of fundus photos> --n 500 --seed 42

Prints the source, the sample size and seed, every wrongly rejected file with its measured values, and the totals.
Read-only: it changes no file and no FundusCheck threshold.
"""
import argparse
import csv
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from app.ml.preprocessing import ImagePreprocessor  # noqa: E402
from app.ml.quality import FundusCheck  # noqa: E402

IMAGE_TYPES = {".jpg", ".jpeg", ".png"}
UPLOAD_LIMIT = 10 * 1024 * 1024  # the API's default MAX_UPLOAD_BYTES


def split_stems(csv_path: Path) -> set[str]:
    with csv_path.open(newline="", encoding="utf-8") as handle:
        # "<id>-600.jpg", "<id>-600-ALL.jpg", ... all name the same source photo <id>.
        return {Path(row["file"]).stem.split("-600")[0] for row in csv.DictReader(handle)}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--images", required=True, help="folder of labelled fundus photos")
    parser.add_argument("--split", default=str(ROOT / "incoming" / "dr_v2" / "test_predictions.csv"))
    parser.add_argument("--n", type=int, default=500)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    held_out = split_stems(Path(args.split))
    candidates = sorted(p for p in Path(args.images).iterdir() if p.suffix.lower() in IMAGE_TYPES and p.stem in held_out)
    if len(candidates) < args.n:
        print(f"only {len(candidates)} held-out images found; need {args.n}")
        return 1
    sample = random.Random(args.seed).sample(candidates, args.n)

    loader, check = ImagePreprocessor(), FundusCheck()
    rejected, over_limit = [], 0
    for path in sample:
        data = path.read_bytes()
        over_limit += len(data) > UPLOAD_LIMIT
        image = loader.load(data)  # same decode and RGB conversion as the API
        if not check.looks_like_fundus(image):
            rejected.append((path.name, check.measure(image)))

    print(f"source: {Path(args.images).resolve()}")
    print(f"held-out images available: {len(candidates)}; sample: {args.n}; seed: {args.seed}")
    for name, m in rejected:
        print(f"REJECTED fundus photo: {name} " + " ".join(f"{k}={v:.2f}" for k, v in m.items()))
    print(f"wrongly rejected as not fundus: {len(rejected)} of {args.n} ({100 * len(rejected) / args.n:.1f}%)")
    print(f"files over the 10 MiB upload limit (the API would refuse them before this check): {over_limit}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
