"""Does the candidate client-side downscale (frontend/scripts/downscale-candidate.ts; rejected, not in the app)
change any server decision? Results and reasoning: docs/performance/downscale/README.md.

Step 1 (browser, the app's real code):  node frontend/scripts/downscale-images.mjs <out> <images...>
Step 2 (this script):                   .venv\\Scripts\\python scripts\\downscale_check.py <out>\\manifest.json

For every image in the manifest the full server pipeline (upload checks, quality gate including the fundus
check, all three models, RiskPolicy, ReferralAdvisor) runs on the original and on what the browser would
upload. A decision is: refused (and why) or accepted, the quality warnings, and per condition positive /
uncertain / severity band / risk level / refer suggested, plus the screening-level referral advice.
Prints one line per image, the largest score change, and exits 1 if any decision differs.

`upscale <src> <dst> --side N` writes enlarged copies (LANCZOS, JPEG quality 95) for a synthetic
large-photo test when no real large photos are available. They are not real camera photos.
"""
import argparse
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from app.core.config import BACKEND_ROOT  # noqa: E402
from app.core.errors import UnprocessableImageError  # noqa: E402
from app.ml.registry import ModelRegistry  # noqa: E402
from app.ml.risk_policy import RiskPolicyFactory  # noqa: E402
from app.services.pipeline import ScreeningPipeline  # noqa: E402

TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png"}


def decide(pipeline: ScreeningPipeline, advisor, path: Path):
    try:
        outcome = pipeline.run(TYPES[path.suffix.lower()], path.read_bytes())
    except UnprocessableImageError as exc:
        return ("refused", str(exc)), {}
    scored = [c for c in outcome.conditions if c.assessment]
    advice = advisor.advise([_Scored(c) for c in scored], bool(outcome.quality.warnings))
    decision = ("accepted", tuple(outcome.quality.warnings), advice.value, tuple(
        (c.condition, c.assessment.positive, c.assessment.uncertain, c.assessment.severity_band,
         str(c.assessment.risk_level), c.assessment.refer_suggested) for c in scored))
    return decision, {c.condition: c.probability for c in scored}


class _Scored:
    def __init__(self, c):
        self.condition, self.positive = c.condition, c.assessment.positive
        self.uncertain, self.refer_suggested = c.assessment.uncertain, c.assessment.refer_suggested
        self.severity_band = c.assessment.severity_band


def compare(manifest: Path) -> int:
    rows = json.loads(manifest.read_text(encoding="utf-8"))
    registry = ModelRegistry(("dr", "glaucoma", "cataract")).discover(ROOT / "models")
    policies = RiskPolicyFactory.from_file(BACKEND_ROOT / "config" / "risk_policy.json")
    pipeline = ScreeningPipeline(registry, policies, 10 * 1024 * 1024, ("image/jpeg", "image/png"))
    advisor = policies.advisor()
    changed_decisions, max_delta, downscaled = [], 0.0, 0
    for row in rows:
        source, output = Path(row["source"]), Path(row["output"])
        if not row["changed"]:
            print(f"unchanged (sent as is)  {source.name}  {row['bytes_before']} B")
            continue
        downscaled += 1
        before, p_before = decide(pipeline, advisor, source)
        after, p_after = decide(pipeline, advisor, output)
        delta = max((abs(p_before[k] - p_after.get(k, p_before[k])) for k in p_before), default=0.0)
        max_delta = max(max_delta, delta)
        same = before == after
        if not same:
            changed_decisions.append(source.name)
        with Image.open(source) as a, Image.open(output) as b:
            sizes = f"{a.size[0]}x{a.size[1]} -> {b.size[0]}x{b.size[1]}"
        print(f"{'same' if same else 'CHANGED':8} {before[0]:8} {source.name}  {sizes}  "
              f"{row['bytes_before']} -> {row['bytes_after']} B  max score change {delta:.4f}")
        if not same:
            print(f"   before: {before}\n   after:  {after}")
    print(f"images: {len(rows)}, downscaled: {downscaled}, decisions changed: {len(changed_decisions)}, "
          f"largest score change: {max_delta:.4f}")
    return 1 if changed_decisions else 0


def upscale(src: Path, dst: Path, side: int) -> int:
    dst.mkdir(parents=True, exist_ok=True)
    files = sorted(p for p in src.iterdir() if p.suffix.lower() in TYPES)
    for path in files:
        with Image.open(path) as image:
            image = image.convert("RGB")
            scale = side / max(image.size)
            large = image.resize((round(image.size[0] * scale), round(image.size[1] * scale)), Image.LANCZOS)
            large.save(dst / f"{path.stem}-{side}.jpg", quality=95)
    print(f"{len(files)} images enlarged to {side} px in {dst}")
    return 0


def main() -> int:
    if sys.argv[1:2] == ["upscale"]:
        parser = argparse.ArgumentParser(prog="downscale_check.py upscale")
        parser.add_argument("src", type=Path)
        parser.add_argument("dst", type=Path)
        parser.add_argument("--side", type=int, default=3000)
        args = parser.parse_args(sys.argv[2:])
        return upscale(args.src, args.dst, args.side)
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("manifest", type=Path)
    return compare(parser.parse_args().manifest)


if __name__ == "__main__":
    sys.exit(main())
