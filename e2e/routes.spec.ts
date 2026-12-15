import { expect, test } from "@playwright/test";
import { SKIP_NO_CREDS, loginAsTestUser, testCredentials } from "./helpers/auth";

type Viewport = { name: string; width: number; height: number };

const VIEWPORTS: Viewport[] = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "laptop-1280x800", width: 1280, height: 800 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "mobile-390x844", width: 390, height: 844 },
  { name: "mobile-small-360x800", width: 360, height: 800 },
];

const PUBLIC_ROUTES: Array<{ path: string; heading: string; file: string }> = [
  { path: "/login", heading: "Career Dashboard", file: "login" },
  { path: "/forgot-password", heading: "Recuperar contraseña", file: "forgot-password" },
  { path: "/reset-password", heading: "Nueva contraseña", file: "reset-password" },
];

const PRIVATE_ROUTES: Array<{ path: string; heading: string; file: string }> = [
  { path: "/", heading: "Dashboard", file: "home" },
  { path: "/tareas", heading: "Tareas", file: "tareas" },
  { path: "/postulaciones", heading: "Postulaciones", file: "postulaciones" },
  { path: "/postulaciones/e2e-test-id", heading: "Postulación e2e-test-id", file: "postulaciones-detail" },
  { path: "/ingles", heading: "Inglés", file: "ingles" },
  { path: "/entrevistas", heading: "Entrevistas", file: "entrevistas" },
  { path: "/marketplace", heading: "Marketplace", file: "marketplace" },
  { path: "/objetivos", heading: "Objetivos y prioridades", file: "objetivos" },
];

for (const viewport of VIEWPORTS) {
  test.describe(`viewport ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of PUBLIC_ROUTES) {
      test(`pública ${route.path} sin sesión`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(String(err)));

        const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
        expect(response?.ok(), `respuesta OK en ${route.path}`).toBeTruthy();
        await expect(page.getByRole("heading", { name: route.heading }).first()).toBeVisible();
        expect(errors, `sin errores JS en ${route.path}`).toEqual([]);

        await page.screenshot({
          path: `e2e/screenshots/${viewport.name}/${route.file}.png`,
          fullPage: true,
        });
      });
    }

    for (const route of PRIVATE_ROUTES) {
      test(`privada ${route.path} anónima redirige a /login`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(String(err)));

        const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
        expect(response?.ok(), `respuesta OK en ${route.path}`).toBeTruthy();
        await page.waitForURL("**/login", { timeout: 10000 });
        await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
        expect(errors, `sin errores JS en ${route.path} anónima`).toEqual([]);
      });

      test(`privada ${route.path} autenticada muestra contenido`, async ({ page }) => {
        test.skip(!testCredentials(), SKIP_NO_CREDS);
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(String(err)));

        await loginAsTestUser(page);
        const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
        expect(response?.ok(), `respuesta OK en ${route.path}`).toBeTruthy();
        await expect(page.getByRole("heading", { name: route.heading }).first()).toBeVisible({
          timeout: 10000,
        });
        expect(errors, `sin errores JS en ${route.path} autenticada`).toEqual([]);

        await page.screenshot({
          path: `e2e/screenshots/${viewport.name}/${route.file}.png`,
          fullPage: true,
        });
      });
    }
  });
}
