# Payload and request schema (panel Q6)

How data moves between the app and the server, and how many bytes each of the three main requests costs.
Measured in the browser by [frontend/e2e/payload.spec.ts](../../../frontend/e2e/payload.spec.ts); every run
appends one line to [payload.jsonl](payload.jsonl).

## Transport

- HTTPS in the hosted deployment (static PWA and API behind TLS). Plain HTTP on `localhost` for the tests.
- JSON for everything except the screening upload, which is `multipart/form-data`.
- Authentication: `Authorization: Bearer <access JWT>` on every call after sign-in; a refresh token renews it.
- No response compression is configured (no gzip middleware), so the JSON sizes below are uncompressed.
- **The photo is sent exactly as captured.** There is no resizing or recompression in the browser. A 1024 px
  downscale was tested and rejected because it changed borderline decisions: see [../downscale/README.md](../downscale/README.md).
- Offline, the same request is stored in IndexedDB (photo included) and sent later, unchanged.

## Request schema (fields and types; no patient data shown)

### Sign-in: `POST /api/auth/login` (JSON)

| Field | Type |
|---|---|
| `email` | string (email) |
| `password` | string |

Response `TokenPair`: `access_token` (string, JWT), `refresh_token` (string, JWT), `token_type` ("bearer"),
`expires_in` (integer, seconds).

### Screening upload: `POST /api/screenings` (multipart/form-data)

| Field | Type | Notes |
|---|---|---|
| `image` | file, `image/jpeg` or `image/png` | at most 10 MB; must decode; quality gate and fundus check on the server |
| `patient_id` | string | server id of the patient (pseudonymous; no name is ever sent) |
| `eye` | `"left"` \| `"right"` | |
| `client_uuid` | string, 8 to 36 chars | created on the device; the server is idempotent on it |
| `captured_at` | ISO 8601 date-time | time of capture on the device, not of upload |
| `patient_consent` | boolean | must be true |
| header `X-Sync-Attempt` | integer | 1 for the first try; counted in sync logs |

Response `ScreeningOut` (JSON): ids and `client_uuid`, `patient_code` (pseudonymous), `eye`, `status`, timestamps,
`quality` {`usable`, `warnings[]`, `sharpness`, `brightness`, `contrast`}, `results[]` (one per condition:
`condition`, `model_available`, `model_version`, `probability`, `threshold`, `positive`, `uncertain`,
`severity_band`, `risk_level`, `recommendation`, `refer_suggested`), `referral_advice`, referral and review
fields, `reviews[]`, `disclaimer`. A photo that fails the quality gate gets HTTP 422 with a plain-language reason
and nothing is stored.

### Decision pull: `GET /api/sync/pull?since=<ISO date-time>` (no body)

Response `SyncPullResponse`: `server_time` (date-time, the next `since`) and `decisions[]`, each with
`screening_id`, `client_uuid`, `status`, `latest_action` (`approve` / `override` / `request_retake` / `comment`
or null), `latest_note` (string or null), `updated_at`. Only decisions changed since `since` are returned.
