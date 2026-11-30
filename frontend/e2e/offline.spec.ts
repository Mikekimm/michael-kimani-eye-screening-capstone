import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import { acceptConsentIfAsked, signIn } from "./helpers";

// Offline registration: a patient registered with the browser offline is queued on the device, a screening
// for that patient is queued with its clientUuid, and both sync (patient first) when the connection returns.
const PHOTO = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "synthetic-fundus.jpg");

type Queued = { kind: string; status: string; clientUuid: string; serverId: string | null; patientClientUuid?: string | null };

const queue = (page: Page) => page.evaluate(() => new Promise<Queued[]>((resolve, reject) => {
  const open = indexedDB.open("retina-offline");
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const request = open.result.transaction("queue").objectStore("queue").getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result as Queued[]);
  };
}));

test("offline: a new patient and its screening are queued on the device and sync when back online", async ({ page, context, browserName }) => {
  // Offline emulation in Firefox and WebKit blocks the lazy-loaded screen page chunk that the service worker would serve from cache, so this runs on Chromium only.
  test.skip(browserName !== "chromium", "offline emulation: Chromium only");
  await signIn(page, process.env.E2E_SEEDED_WORKER_EMAIL!);
  await acceptConsentIfAsked(page);
  await page.goto("/patients/new");
  await expect(page.getByRole("button", { name: "Register patient" })).toBeVisible(); // page loaded before going offline
  await context.setOffline(true);

  await page.getByRole("button", { name: "Register patient" }).click();
  await expect(page.getByText(/saved on this device and will sync later/)).toBeVisible();
  const [patient] = await queue(page);
  expect(patient).toMatchObject({ kind: "patient", status: "pending" });

  await page.getByRole("button", { name: "Left eye" }).click();
  await page.locator('input[type="file"][accept="image/jpeg,image/png"]').setInputFiles(PHOTO);
  await page.getByLabel(/The patient agreed/).check();
  await page.getByRole("button", { name: "Save for sync" }).click();
  await expect(page).toHaveURL(/\/history$/);
  const screening = (await queue(page)).find((i) => i.kind === "screening");
  expect(screening).toMatchObject({ status: "pending", patientClientUuid: patient!.clientUuid });

  await context.setOffline(false);
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect.poll(async () => (await queue(page)).map((i) => `${i.kind}:${i.status}`).sort(), { timeout: 60_000 })
    .toEqual(["patient:synced", "screening:synced"]);
  const synced = await queue(page);
  await page.goto(`/screenings/${synced.find((i) => i.kind === "screening")!.serverId}`);
  await expect(page.getByTestId("result-dr")).toBeVisible();
});
