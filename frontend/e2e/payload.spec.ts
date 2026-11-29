import { appendFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, type CDPSession, type Page, type Request } from "@playwright/test";

import { acceptConsentIfAsked, approveAsAdmin, askSpecialist, registerPatient, signIn, signUp } from "./helpers";

// Panel Q6: bytes on the wire for sign-in, one screening upload and the decision pull, and the screening
// round trip on the throttled profile, with the photo sent exactly as the app sends it today (no resizing).
// Sizes come from the browser (Playwright request.sizes()): headers + body, request and response.
// The optional real photo is read from PAYLOAD_PHOTO or the single image directly inside incoming/
// (git-ignored, never committed); without it only the synthetic fixture is measured.
// Throttling is Chrome DevTools emulation, not a physical phone or a real network.

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "..", "..", "docs", "performance", "payload");
const FIXTURE = path.join(here, "fixtures", "synthetic-fundus.jpg");
const RUNS = 3;
const THROTTLED = { cpuRate: 6, latencyMs: 400, downKbps: 400, upKbps: 400 };

function realPhoto(): string | null {
  if (process.env.PAYLOAD_PHOTO) return process.env.PAYLOAD_PHOTO;
  const dir = path.join(here, "..", "..", "incoming");
  if (!existsSync(dir)) return null;
  const images = readdirSync(dir).filter((n) => /\.(jpe?g|png)$/i.test(n) && statSync(path.join(dir, n)).isFile());
  return images.length === 1 ? path.join(dir, images[0]!) : null;
}

async function wire(request: Request) {
  const s = await request.sizes();
  // Chromium does not report multipart (Blob) bodies in sizes(); the Content-Length it sent is exact.
  const sentLength = Number((await request.allHeaders())["content-length"] ?? 0);
  const body = s.requestBodySize || sentLength;
  return {
    request_headers: s.requestHeadersSize, request_body: body,
    request_body_source: s.requestBodySize ? "sizes()" : sentLength ? "content-length header" : request.method() === "GET" ? "none (GET)" : "not reported",
    response_headers: s.responseHeadersSize, response_body: s.responseBodySize,
    total: s.requestHeadersSize + body + s.responseHeadersSize + s.responseBodySize,
  };
}

async function throttle(cdp: CDPSession, on: boolean) {
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: on ? THROTTLED.cpuRate : 1 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", on
    ? { offline: false, latency: THROTTLED.latencyMs, downloadThroughput: (THROTTLED.downKbps * 1024) / 8, uploadThroughput: (THROTTLED.upKbps * 1024) / 8 }
    : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
}

/** One screening through the UI; returns the upload request, the time from Analyse to the answer, and the outcome. */
async function screen(page: Page, patient: { id: string; code: string }, file: string, eye: "Left eye" | "Right eye") {
  await page.goto(`/screen?patient=${patient.id}`);
  await page.getByRole("button", { name: `Continue with ${patient.code}` }).click();
  await page.getByRole("button", { name: eye }).click();
  await page.locator('input[type="file"][accept="image/jpeg,image/png"]').setInputFiles(file);
  await page.getByLabel(/The patient agreed/).check();
  const upload = page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/api/screenings", { timeout: 300_000 });
  const start = Date.now();
  await page.getByRole("button", { name: "Analyse", exact: true }).click();
  const answer = page.getByTestId("result-dr").or(page.getByTestId("photo-rejected"));
  await expect(answer).toBeVisible({ timeout: 300_000 });
  const ms = Date.now() - start;
  const outcome = (await page.getByTestId("photo-rejected").isVisible()) ? "refused by the quality gate" : "scored";
  return { request: await upload, ms, outcome };
}

test("payload: sign-in, screening upload and decision pull bytes; throttled round trip", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "mobile-chromium", "CDP throttling: one Chromium project only");
  test.setTimeout(30 * 60_000);
  const email = "payload.nurse@example.org";
  await signUp(page, "Payload Nurse", email);
  await approveAsAdmin(page, email);

  const login = page.waitForRequest((r) => new URL(r.url()).pathname === "/api/auth/login");
  await signIn(page, email);
  await acceptConsentIfAsked(page);
  const signInBytes = await wire(await login);
  const patient = await registerPatient(page);

  const photos: { label: string; file: string }[] = [{ label: "synthetic fixture", file: FIXTURE }];
  const real = realPhoto();
  if (real) photos.push({ label: "real fundus photo (one photo)", file: real });

  const cdp = await page.context().newCDPSession(page);
  const uploads: Record<string, unknown>[] = [];
  let lastScored: string | null = null;
  for (const photo of photos) {
    for (const profile of ["no-throttling", "throttled"] as const) {
      await throttle(cdp, profile === "throttled");
      const runs: number[] = [];
      let bytes: Awaited<ReturnType<typeof wire>> | null = null;
      let outcome = "";
      for (let i = 0; i < RUNS; i++) {
        const r = await screen(page, patient, photo.file, i % 2 ? "Right eye" : "Left eye");
        runs.push(r.ms);
        bytes ??= await wire(r.request);
        outcome = r.outcome;
        if (r.outcome === "scored") lastScored = page.url();
      }
      const sorted = [...runs].sort((a, b) => a - b);
      uploads.push({ photo: photo.label, file_bytes: statSync(photo.file).size, profile, outcome, wire: bytes,
        runs_ms: runs, median_ms: sorted[Math.floor(sorted.length / 2)] });
    }
  }
  await throttle(cdp, false);

  // Decision pull with one specialist decision waiting: ask, the specialist approves, then "Sync now".
  expect(lastScored, "at least one scored screening").toBeTruthy();
  await page.goto(lastScored!);
  await askSpecialist(page, "Payload test: please review.");
  const screeningId = lastScored!.split("/").pop()!;
  const spec = await page.request.post("/api/auth/login", { data: { email: process.env.E2E_SPECIALIST_EMAIL, password: process.env.E2E_PASSWORD } });
  const review = await page.request.post(`/api/reviews/${screeningId}`, {
    headers: { Authorization: `Bearer ${(await spec.json()).access_token}` }, data: { action: "approve", note: "Payload test." } });
  expect(review.status()).toBe(201);
  await page.goto("/history");
  const pull = page.waitForRequest((r) => new URL(r.url()).pathname === "/api/sync/pull");
  await page.getByRole("button", { name: "Sync now" }).click();
  const pullRequest = await pull;
  const pullBody = await (await pullRequest.response())!.json();
  const pullBytes = await wire(pullRequest);

  const record = {
    measured_at: new Date().toISOString(), browser: `${browserName} (${info.project.name})`, throttled_profile: THROTTLED,
    sign_in: signInBytes, screening_upload: uploads,
    decision_pull: { decisions_in_response: pullBody.decisions.length, wire: pullBytes },
  };
  mkdirSync(OUT, { recursive: true });
  appendFileSync(path.join(OUT, "payload.jsonl"), JSON.stringify(record) + "\n");
  console.log(JSON.stringify(record, null, 2));
});
