import { expect, test } from "@playwright/test";
import {
  SKIP_NO_CREDS,
  SKIP_NO_CREDS_B,
  loginAsTestUser,
  loginAsTestUserB,
  testCredentials,
  testCredentialsB,
} from "./helpers/auth";

function uniqueKey(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

async function createObjective(
  page: import("@playwright/test").Page,
  key: string,
  title: string,
): Promise<void> {
  await page.getByLabel("Clave").fill(key);
  await page.getByLabel("Título").fill(title);
  await page.getByRole("button", { name: "Crear objetivo" }).click();
  await expect(page.getByText(`Clave: ${key}`, { exact: true })).toBeVisible({ timeout: 10000 });
}

test.describe("objetivos reales", () => {
  test("lista, crea y persiste tras recargar (sin owner_id en el POST)", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    let postedKeys: Array<string> | null = null;
    page.on("request", (request) => {
      if (request.url().includes("/rest/objectives") && request.method() === "POST") {
        try {
          postedKeys = Object.keys(JSON.parse(request.postData() ?? "null") as object).sort();
        } catch {
          postedKeys = ["unparseable"];
        }
      }
    });

    const key = uniqueKey("e2e-obj");
    await loginAsTestUser(page);
    await page.goto("/objetivos");
    await expect(page.getByRole("heading", { name: "Objetivos y prioridades" }).first()).toBeVisible({
      timeout: 10000,
    });
    await createObjective(page, key, `Título ${key}`);
    expect(postedKeys, "el POST no incluye owner_id").toEqual(["key", "title"]);

    await page.reload();
    await expect(page.getByText(`Clave: ${key}`, { exact: true })).toBeVisible({ timeout: 10000 });
    expect(errors, "sin errores JS").toEqual([]);
  });

  test("valida campos obligatorios sin llamar al backend", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let posts = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/objectives") && request.method() === "POST") posts += 1;
    });

    await loginAsTestUser(page);
    await page.goto("/objetivos");
    await page.getByLabel("Clave").fill("   ");
    await page.getByLabel("Título").fill("Algo válido");
    await page.getByRole("button", { name: "Crear objetivo" }).click();
    await expect(page.getByText("La clave es obligatoria.")).toBeVisible({ timeout: 10000 });
    expect(posts, "sin POST al backend con datos inválidos").toEqual(0);
  });

  test("clave duplicada muestra error del backend", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const key = uniqueKey("e2e-dup");

    await loginAsTestUser(page);
    await page.goto("/objetivos");
    await createObjective(page, key, `Título ${key}`);
    await page.getByLabel("Clave").fill(key);
    await page.getByLabel("Título").fill(`Otro ${key}`);
    await page.getByRole("button", { name: "Crear objetivo" }).click();
    await expect(page.getByText("Ya existe un objetivo con esa clave.")).toBeVisible({
      timeout: 10000,
    });
  });

  test("estado vacío cuando no hay objetivos (respuesta simulada)", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    // A/B tienen filas de E2.6.2: el vacío se fuerza a nivel de red sin tocar la DB.
    await page.route("**/rest/objectives*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
    );

    await loginAsTestUser(page);
    await page.goto("/objetivos");
    await expect(page.getByText("No hay objetivos todavía")).toBeVisible({ timeout: 10000 });
    await page.unroute("**/rest/objectives*");
  });

  test("error del backend ofrece reintentar y se recupera", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    await page.route("**/rest/objectives*", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "boom", code: "PGRST000", details: "", hint: "" }),
      }),
    );

    await loginAsTestUser(page);
    await page.goto("/objetivos");
    await expect(page.getByText("No se pudieron cargar los objetivos")).toBeVisible({
      timeout: 10000,
    });
    await page.unroute("**/rest/objectives*");
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("heading", { name: "Objetivos y prioridades" }).first()).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText("No se pudieron cargar los objetivos")).toHaveCount(0);
  });

  test("aislamiento A/B: cada uno ve solo lo suyo", async ({ browser }) => {
    test.skip(!testCredentials() || !testCredentialsB(), `${SKIP_NO_CREDS} / ${SKIP_NO_CREDS_B}`);
    const keyA = uniqueKey("e2e-a");
    const keyB = uniqueKey("e2e-b");

    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await loginAsTestUser(pageA);
    await pageA.goto("/objetivos");
    await createObjective(pageA, keyA, `De A ${keyA}`);

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await loginAsTestUserB(pageB);
    await pageB.goto("/objetivos");
    await expect(pageB.getByRole("heading", { name: "Objetivos y prioridades" }).first()).toBeVisible({
      timeout: 10000,
    });
    await expect(pageB.getByText(`Clave: ${keyA}`, { exact: true })).toHaveCount(0);
    await createObjective(pageB, keyB, `De B ${keyB}`);

    await pageA.reload();
    await expect(pageA.getByText(`Clave: ${keyA}`, { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(pageA.getByText(`Clave: ${keyB}`, { exact: true })).toHaveCount(0);

    await ctxA.close();
    await ctxB.close();
  });
});
