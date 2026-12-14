import { expect, test } from "@playwright/test";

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

    test("las 7 secciones son visibles y navegan", async ({ page }) => {
      await page.goto("/");
      const nav = page.getByRole("navigation", { name: "Principal móvil" });
      for (const s of SECTIONS) {
        await expect(nav.getByRole("link", { name: s.label })).toBeVisible();
      }
      for (const s of SECTIONS) {
        await nav.getByRole("link", { name: s.label }).click();
        await expect(page).toHaveURL(s.path);
        await expect(page.getByRole("heading", { name: s.heading }).first()).toBeVisible();
      }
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

test.describe("H4 CTAs deshabilitados sin backend", () => {
  test("acciones sin backend no aparentan funcionar", async ({ page }) => {
    await page.goto("/tareas");
    await expect(page.getByRole("button", { name: "Nueva tarea" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Crear tarea" })).toBeDisabled();
    await page.goto("/postulaciones");
    await expect(page.getByRole("button", { name: "Nueva postulación" })).toBeDisabled();
    await expect(
      page.getByRole("link", { name: "Ver ejemplo de detalle" }),
    ).toBeEnabled();
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Entrar" })).toBeDisabled();
    await page.goto("/forgot-password");
    await expect(page.getByRole("button", { name: "Enviar enlace" })).toBeDisabled();
    await page.goto("/reset-password");
    await expect(page.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });
});

test.describe("H5 skip-link con teclado", () => {
  test("salta al contenido principal", async ({ page }) => {
    await page.goto("/tareas");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar al contenido principal" });
    await expect(skip).toBeVisible();
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page.locator("#contenido-principal")).toBeFocused();
  });
});
