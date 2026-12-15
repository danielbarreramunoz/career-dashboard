import { expect, test } from "@playwright/test";

/**
 * Sesión expirada o inválida: la app debe impedir operar y pedir login.
 * No requiere credenciales (parte de anónimo con el backend simulado caído en auth).
 */
test.describe("sesión expirada", () => {
  test("sin auth válida redirige a /login sin mostrar contenido privado", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.route("**/localhost:3001/auth/**", (route) =>
      route.fulfill({ status: 401, contentType: "application/json", body: "{}" }),
    );
    await page.goto("/tareas", { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/login", { timeout: 10000 });
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    await expect(page.getByText("Por hacer", { exact: false })).toHaveCount(0);
    expect(errors, "sin errores JS con sesión expirada").toEqual([]);
  });
});
