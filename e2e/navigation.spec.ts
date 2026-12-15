import { expect, test } from "@playwright/test";
import { SKIP_NO_CREDS, loginAsTestUser, logout, testCredentials } from "./helpers/auth";

const SECTIONS = [
  { label: "Dashboard", heading: "Dashboard", path: "/" },
  { label: "Tareas", heading: "Tareas", path: "/tareas" },
  { label: "Postulaciones", heading: "Postulaciones", path: "/postulaciones" },
  { label: "Inglés", heading: "Inglés", path: "/ingles" },
  { label: "Entrevistas", heading: "Entrevistas", path: "/entrevistas" },
  { label: "Marketplace", heading: "Marketplace", path: "/marketplace" },
  { label: "Objetivos", heading: "Objetivos y prioridades", path: "/objetivos" },
];

for (const viewport of [
  { name: "mobile-390x844", width: 390, height: 844 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
]) {
  test.describe(`H1 navegación ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("las 7 secciones son visibles y navegan (con sesión)", async ({ page }) => {
      test.skip(!testCredentials(), SKIP_NO_CREDS);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(String(err)));

      await loginAsTestUser(page);
      const nav = page.getByRole("navigation", { name: "Principal móvil" });
      for (const s of SECTIONS) {
        await expect(nav.getByRole("link", { name: s.label })).toBeVisible();
      }
      for (const s of SECTIONS) {
        await nav.getByRole("link", { name: s.label }).click();
        await expect(page).toHaveURL(s.path);
        await expect(page.getByRole("heading", { name: s.heading }).first()).toBeVisible();
      }
      expect(errors, "sin errores JS en H1").toEqual([]);
    });
  });
}

test.describe("H2/H3 header responsive 360x800", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("sin scroll horizontal en rutas clave", async ({ page }) => {
    for (const path of ["/", "/tareas", "/postulaciones", "/objetivos", "/login"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `overflow en ${path}`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("H4 login real", () => {
  test("credenciales inválidas muestran error y no redirigen", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.goto("/login");
    await page.getByLabel("Email").fill("nadie@example.com");
    await page.getByLabel("Contraseña").fill("probe-incorrecta-12345");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert")).toContainText("Email o contraseña incorrectos.", {
      timeout: 10000,
    });
    await expect(page).toHaveURL("/login");
    expect(errors, "sin errores JS en login inválido").toEqual([]);
  });

  test("login válido redirige a la ruta original", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    const creds = testCredentials();
    if (!creds) throw new Error(SKIP_NO_CREDS);

    await page.goto("/objetivos");
    await page.waitForURL("**/login", { timeout: 10000 });
    await page.getByLabel("Email").fill(creds.email);
    await page.getByLabel("Contraseña").fill(creds.password);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL("/objetivos", { timeout: 15000 });
    await expect(
      page.getByRole("heading", { name: "Objetivos y prioridades" }).first(),
    ).toBeVisible({ timeout: 10000 });
    expect(errors, "sin errores JS en login válido").toEqual([]);
  });

  test("logout protege de nuevo las rutas privadas", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));

    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await logout(page);
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    await page.goto("/tareas");
    await page.waitForURL("**/login", { timeout: 10000 });
    expect(errors, "sin errores JS en logout").toEqual([]);
  });

  test("recuperación de contraseña sigue pendiente (deshabilitada)", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("button", { name: "Enviar enlace" })).toBeDisabled();
    await page.goto("/reset-password");
    await expect(page.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });
});

test.describe("H5 skip-link con teclado", () => {
  test("salta al contenido principal (con sesión)", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar al contenido principal" });
    await expect(skip).toBeVisible();
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page.locator("#contenido-principal")).toBeFocused();
  });
});
