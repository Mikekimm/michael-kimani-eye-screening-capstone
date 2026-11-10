# Client-side photo downscale: tested and rejected (10 Nov 2026)

**Question (panel Q6):** should the app shrink photos in the browser before upload (longest side 1024 px,
JPEG quality 0.85) to cut upload bytes on slow networks?

**Answer: no. It is not in the app.** It changed screening decisions on borderline photos.

## What was tested

The candidate code (`frontend/scripts/downscale-candidate.ts`) ran in local Chromium on three sets of images.
Photos with a longest side of 1024 px or less, or with an EXIF rotation, were left unchanged. The full server
pipeline then ran on the original and on the downscaled copy: upload checks, quality gate including the
fundus check, all three models, RiskPolicy and ReferralAdvisor. A "decision" is: refused or accepted, the
quality warnings, and for each condition positive / uncertain / severity band / risk level / refer suggested,
plus the screening-level referral advice.

| Set | Images | Downscaled | Decisions changed | Largest score change | Raw output |
|---|---|---|---|---|---|
| 24 parity fundus photos (originals, 224 to 1050 px) | 24 | 1 | 0 | 0.042 | [check-parity.txt](check-parity.txt) |
| The same 24 photos enlarged to 3000 px (synthetic, LANCZOS, JPEG quality 95) | 24 | 24 | **5** | 0.063 | [check-large.txt](check-large.txt) |
| Non-eye images (app screenshots and diagrams) | 77 | 71 | 0 | 0.000 | [check-other.txt](check-other.txt) |

- **Fundus check:** no change in any set. The same 3 real fundus photos are refused before and after, and no
  non-eye image is accepted.
- **The 5 changed decisions** (`sample_10`, `12`, `13`, `14`, `22` at 3000 px) are borderline cases. Scores
  moved by 0.006 to 0.063 and crossed a threshold or an uncertainty-band edge. For example, `sample_12` went
  from DR band 2 / "No referral needed" to band 3, uncertain / "Uncertain, consider asking a specialist".
- **Bytes on the 3000 px copies:** about 10 times smaller (for example 721,119 to 74,693 B).

The rule set in advance was: ship only if no screening or fundus decision changes. Five changed, so it was
not shipped.

## Limitations

- The 3000 px images are enlarged 600 px photos, not real camera photos. Only one real photo (1050 px) was
  large enough to be downscaled.
- The non-eye set is the working-tree content of `docs/screenshots` and `docs/diagrams` on the day of the run.
- **Borderline scores shift with any re-encoding.** Score changes of 0.03 to 0.06 are about the size of
  the parity test's own tolerance (0.03). Any resize or JPEG re-encode can move a borderline photo across a
  threshold, and that includes the phone camera's own JPEG compression, which the app does not control.
  This is a property of the models near their thresholds, not of this one change.

## Rerun

From the repository root (the parity photos come from `dr_v2_results.zip`, unzipped into `incoming/dr_v2`):

```
.venv\Scripts\python scripts\downscale_check.py upscale incoming\dr_v2\parity <tmp>\large3000 --side 3000
cd frontend
node scripts\downscale-images.mjs <tmp>\ds-parity ..\incoming\dr_v2\parity
node scripts\downscale-images.mjs <tmp>\ds-large <tmp>\large3000
node scripts\downscale-images.mjs <tmp>\ds-other ..\docs\screenshots ..\docs\diagrams
cd ..
.venv\Scripts\python scripts\downscale_check.py <tmp>\ds-parity\manifest.json
.venv\Scripts\python scripts\downscale_check.py <tmp>\ds-large\manifest.json
.venv\Scripts\python scripts\downscale_check.py <tmp>\ds-other\manifest.json
```

The compare step exits 1 when any decision changes. The run above was done twice and gave identical results.
