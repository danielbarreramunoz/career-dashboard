import { expect, test } from "@playwright/test";
import {
  SKIP_NO_CREDS,
  SKIP_NO_CREDS_B,
  loginAsTestUser,
  loginAsTestUserB,
  testCredentials,
  testCredentialsB,
} from "./helpers/auth";

function uniqueTitle(tag: string): string {
  return `E2E T ${tag} ${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/**
 * Los títulos aparecen en la lista, en el `<select>` de tareas y en filas
 * de tiempo: TODA aserción sobre filas se acota a su sección para evitar
 * ambigüedades por coincidencia múltiple.
 */
function taskList(page: import("@playwright/test").Page) {
  return page.locator("section", { has: page.getByRole("heading", { name: "Tareas", exact: true }) });
}

function taskRow(page: import("@playwright/test").Page, title: string) {
  return taskList(page).locator("li", { hasText: title });
}

function timeList(page: import("@playwright/test").Page) {
  return page.locator("section", { has: page.getByRole("heading", { name: "Tiempo registrado" }) });
}

function timeRow(page: import("@playwright/test").Page, note: string) {
  return timeList(page).locator("li", { hasText: note });
}

async function createTask(page: import("@playwright/test").Page, title: string): Promise<void> {
  await page.getByLabel("Título").fill(title);
  await page.getByRole("button", { name: "Crear tarea" }).click();
  await expect(taskList(page).getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
}

test.describe("tareas reales", () => {
  test("lista, crea con campos y persiste tras recargar (sin owner_id en el POST)", async ({
    page,
  }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    let postedKeys: Array<string> | null = null;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "POST") {
        try {
          postedKeys = Object.keys(JSON.parse(request.postData() ?? "null") as object).sort();
        } catch {
          postedKeys = ["unparseable"];
        }
      }
    });

    const title = uniqueTitle("full");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Notas (opcional)").fill(`Notas de ${title}`);
    await page.getByLabel("Prioridad").selectOption("high");
    await page.getByLabel("Vence el (opcional)").fill("2026-12-31");
    await page.getByRole("button", { name: "Crear tarea" }).click();
    const row = page.locator("li", { hasText: title });
    await expect(row.getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(row.getByText("Alta", { exact: true })).toBeVisible();
    await expect(row.getByText("Vence: 2026-12-31")).toBeVisible();
    await expect(row.getByText("Sin categoría")).toBeVisible();
    expect(postedKeys, "el POST no incluye owner_id ni estado").toEqual([
      "due_on",
      "notes",
      "priority",
      "title",
    ]);

    await page.reload();
    await expect(taskList(page).getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
    expect(errors, "sin errores JS").toEqual([]);
  });

  test("valida título obligatorio sin llamar al backend", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let posts = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "POST") posts += 1;
    });

    await loginAsTestUser(page);
    await page.goto("/tareas");
    await page.getByLabel("Título").fill("   ");
    await page.getByRole("button", { name: "Crear tarea" }).click();
    await expect(page.getByText("El título es obligatorio.")).toBeVisible({ timeout: 10000 });
    expect(posts, "sin POST al backend con datos inválidos").toEqual(0);
  });

  test("muestra error del backend y reintenta", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    await page.route("**/rest/tasks*", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "boom", code: "PGRST000", details: "", hint: "" }),
      }),
    );

    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByText("No se pudieron cargar las tareas")).toBeVisible({
      timeout: 10000,
    });
    await page.unroute("**/rest/tasks*");
    await taskList(page).getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await expect(page.getByText("No se pudieron cargar las tareas")).toHaveCount(0);
  });

  test("estado vacío cuando no hay tareas (respuesta simulada)", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    // Las corridas acumulan filas propias: el vacío se fuerza a nivel de
    // red sin tocar la DB (igual que en objetivos).
    await page.route("**/rest/tasks*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
    );

    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByText("No hay tareas todavía")).toBeVisible({ timeout: 10000 });
    await page.unroute("**/rest/tasks*");
  });

  test("edita título y campos con persistencia y sin owner_id en el PATCH", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    let patchedKeys: Array<string> | null = null;
    let patchedBody: Record<string, unknown> | null = null;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "PATCH") {
        try {
          patchedBody = JSON.parse(request.postData() ?? "null") as Record<string, unknown>;
          patchedKeys = Object.keys(patchedBody).sort();
        } catch {
          patchedKeys = ["unparseable"];
        }
      }
    });

    const title = uniqueTitle("E2E T edit");
    const newTitle = `${title} editado`;
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({ timeout: 10000 });
    await createTask(page, title);

    const row = taskRow(page, title);
    await row.getByRole("button", { name: "Editar" }).click();
    const editForm = page.locator("li", { has: page.getByRole("button", { name: "Guardar" }) });
    await editForm.getByLabel("Título").fill(newTitle);
    await editForm.getByLabel("Notas (opcional)").fill("Notas editadas");
    await editForm.getByLabel("Prioridad").selectOption("low");
    await editForm.getByLabel("Estado").selectOption("done");
    await editForm.getByRole("button", { name: "Guardar" }).click();
    await expect(taskList(page).getByText(newTitle, { exact: true })).toBeVisible({ timeout: 10000 });
    const editedRow = taskRow(page, newTitle);
    await expect(editedRow.getByText("Hecha · Sin categoría")).toBeVisible();
    await expect(editedRow.getByText("Baja", { exact: true })).toBeVisible();
    expect(patchedKeys, "el PATCH no incluye owner_id").toEqual([
      "completed_at",
      "due_on",
      "notes",
      "priority",
      "status",
      "title",
    ]);
    expect(patchedBody?.status, "cambio a done").toEqual("done");
    expect(typeof patchedBody?.completed_at, "coherencia completed_at").toEqual("string");

    await page.reload();
    await expect(taskList(page).getByText(newTitle, { exact: true })).toBeVisible({ timeout: 10000 });
    expect(errors, "sin errores JS").toEqual([]);
  });

  test("cancela la edición sin cambios ni peticiones", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let patches = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "PATCH") patches += 1;
    });

    const title = uniqueTitle("E2E T noedit");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await createTask(page, title);
    const row = taskRow(page, title);
    await row.getByRole("button", { name: "Editar" }).click();
    const editForm = page.locator("li", { has: page.getByRole("button", { name: "Guardar" }) });
    await editForm.getByLabel("Título").fill(`${title} cambiado`);
    await editForm.getByRole("button", { name: "Cancelar" }).click();
    await expect(taskList(page).getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
    expect(patches, "cancelar no envía PATCH").toEqual(0);
  });

  test("valida en edición sin llamar al backend", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let patches = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "PATCH") patches += 1;
    });

    const title = uniqueTitle("E2E T valedit");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await createTask(page, title);
    const row = taskRow(page, title);
    await row.getByRole("button", { name: "Editar" }).click();
    const editForm = page.locator("li", { has: page.getByRole("button", { name: "Guardar" }) });
    await editForm.getByLabel("Título").fill("   ");
    await editForm.getByRole("button", { name: "Guardar" }).click();
    await expect(editForm.getByText("El título es obligatorio.")).toBeVisible({ timeout: 10000 });
    expect(patches, "sin PATCH con datos inválidos").toEqual(0);
  });

  test("elimina con confirmación y persiste tras recargar", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let deletes = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/tasks") && request.method() === "DELETE") deletes += 1;
    });

    const title = uniqueTitle("E2E T del");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await createTask(page, title);
    const row = taskRow(page, title);
    await row.getByRole("button", { name: "Eliminar" }).click();
    await row.getByRole("button", { name: "Cancelar" }).click();
    await expect(taskList(page).getByText(title, { exact: true })).toBeVisible();
    expect(deletes, "cancelar no envía DELETE").toEqual(0);
    await row.getByRole("button", { name: "Eliminar" }).click();
    await row.getByRole("button", { name: "Confirmar" }).click();
    await expect(taskList(page).getByText(title, { exact: true })).toHaveCount(0, { timeout: 10000 });
    expect(deletes, "un solo DELETE tras confirmar").toEqual(1);

    await page.reload();
    await expect(taskList(page).getByText(title, { exact: true })).toHaveCount(0, { timeout: 10000 });
  });

  test("muestra error al eliminar y reintenta con éxito", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const title = uniqueTitle("E2E T delerr");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await createTask(page, title);
    const row = page.locator("li", { hasText: title });
    await page.route("**/rest/tasks*", (route) => {
      if (route.request().method() === "DELETE") {
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "boom", code: "PGRST000", details: "", hint: "" }),
        });
      }
      return route.continue();
    });
    await row.getByRole("button", { name: "Eliminar" }).click();
    await row.getByRole("button", { name: "Confirmar" }).click();
    await expect(row.getByRole("alert")).toContainText("boom", { timeout: 10000 });
    await expect(taskList(page).getByText(title, { exact: true })).toBeVisible();
    await page.unroute("**/rest/tasks*");
    await row.getByRole("button", { name: "Confirmar" }).click();
    await expect(taskList(page).getByText(title, { exact: true })).toHaveCount(0, { timeout: 10000 });
  });

  test("aislamiento A/B: cada uno ve solo lo suyo", async ({ browser }) => {
    test.skip(!testCredentials() || !testCredentialsB(), `${SKIP_NO_CREDS} / ${SKIP_NO_CREDS_B}`);
    const titleA = uniqueTitle("task-a");
    const titleB = uniqueTitle("task-b");

    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await loginAsTestUser(pageA);
    await pageA.goto("/tareas");
    await createTask(pageA, titleA);

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await loginAsTestUserB(pageB);
    await pageB.goto("/tareas");
    await expect(pageB.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await expect(taskList(pageB).getByText(titleA, { exact: true })).toHaveCount(0);
    await createTask(pageB, titleB);

    await pageA.reload();
    await expect(taskList(pageA).getByText(titleA, { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(taskList(pageA).getByText(titleB, { exact: true })).toHaveCount(0);

    await ctxA.close();
    await ctxB.close();
  });
});

function uniqueNote(): string {
  return `E2E TE ${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

test.describe("registro de tiempo", () => {
  test("registra tiempo en una tarea y persiste tras recargar (sin owner_id en el POST)", async ({
    page,
  }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    let postedKeys: Array<string> | null = null;
    page.on("request", (request) => {
      if (request.url().includes("/rest/time_entries") && request.method() === "POST") {
        try {
          postedKeys = Object.keys(JSON.parse(request.postData() ?? "null") as object).sort();
        } catch {
          postedKeys = ["unparseable"];
        }
      }
    });

    const title = uniqueTitle("E2E T time");
    const note = uniqueNote();
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await createTask(page, title);

    const timeSection = page.locator("section", { has: page.getByRole("heading", { name: "Registrar tiempo" }) });
    await timeSection.getByLabel("Tarea").selectOption({ label: title });
    await timeSection.getByLabel("Fecha").fill("2026-12-10");
    await timeSection.getByLabel("Minutos").fill("90");
    await timeSection.getByLabel("Nota (opcional)").fill(note);
    await timeSection.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(page.getByText(note, { exact: true })).toBeVisible({ timeout: 10000 });
    const entryRow = timeRow(page, note);
    await expect(entryRow.getByText("1 h 30 min · 2026-12-10")).toBeVisible();
    await expect(entryRow.getByText("2026-12-10")).toBeVisible();
    expect(postedKeys, "el POST no incluye owner_id ni objective_id").toEqual([
      "entry_on",
      "minutes",
      "note",
      "task_id",
    ]);

    await page.reload();
    await expect(timeList(page).getByText(note, { exact: true })).toBeVisible({ timeout: 10000 });
    expect(errors, "sin errores JS").toEqual([]);
  });

  test("valida duración y fecha sin llamar al backend", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    let posts = 0;
    page.on("request", (request) => {
      if (request.url().includes("/rest/time_entries") && request.method() === "POST") posts += 1;
    });

    const title = uniqueTitle("E2E T timeval");
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await createTask(page, title);
    const timeSection = page.locator("section", { has: page.getByRole("heading", { name: "Registrar tiempo" }) });
    // Nota: vaciar el date nativo no propaga a React en headless; la rama
    // de fecha vacía está cubierta en unit tests. Aquí se prueba el bloqueo
    // con minutos inválidos (fecha válida por defecto).
    await timeSection.getByLabel("Tarea").selectOption({ label: title });
    await timeSection.getByLabel("Minutos").fill("0");
    await timeSection.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(timeSection.getByText("Minutos debe ser un entero mayor a 0.")).toBeVisible({
      timeout: 10000,
    });
    expect(posts, "sin POST al backend con datos inválidos").toEqual(0);
  });

  test("muestra error del backend y reintenta", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    const title = uniqueTitle("E2E T timeerr");
    const note = uniqueNote();
    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await createTask(page, title);
    const timeSection = page.locator("section", { has: page.getByRole("heading", { name: "Registrar tiempo" }) });
    await page.route("**/rest/time_entries*", (route) => {
      if (route.request().method() === "POST") {
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "boom", code: "PGRST000", details: "", hint: "" }),
        });
      }
      return route.continue();
    });
    await timeSection.getByLabel("Tarea").selectOption({ label: title });
    await timeSection.getByLabel("Fecha").fill("2026-12-11");
    await timeSection.getByLabel("Minutos").fill("30");
    await timeSection.getByLabel("Nota (opcional)").fill(note);
    await timeSection.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(timeSection.getByText("boom")).toBeVisible({ timeout: 10000 });
    await page.unroute("**/rest/time_entries*");
    await timeSection.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(page.getByText(note, { exact: true })).toBeVisible({ timeout: 10000 });
  });

  test("estado vacío cuando no hay registros (respuesta simulada)", async ({ page }) => {
    test.skip(!testCredentials(), SKIP_NO_CREDS);
    await page.route("**/rest/time_entries*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
    );

    await loginAsTestUser(page);
    await page.goto("/tareas");
    await expect(page.getByText("Sin registros de tiempo")).toBeVisible({ timeout: 10000 });
    await page.unroute("**/rest/time_entries*");
  });

  test("aislamiento A/B en tiempo registrado", async ({ browser }) => {
    test.skip(!testCredentials() || !testCredentialsB(), `${SKIP_NO_CREDS} / ${SKIP_NO_CREDS_B}`);
    const titleA = uniqueTitle("E2E T ttime-a");
    const titleB = uniqueTitle("E2E T ttime-b");
    const noteA = uniqueNote();
    const noteB = uniqueNote();

    const ctxA = await browser.newContext();
    const pageA = await ctxA.newPage();
    await loginAsTestUser(pageA);
    await pageA.goto("/tareas");
    await expect(pageA.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await createTask(pageA, titleA);
    const timeA = pageA.locator("section", { has: pageA.getByRole("heading", { name: "Registrar tiempo" }) });
    await timeA.getByLabel("Tarea").selectOption({ label: titleA });
    await timeA.getByLabel("Fecha").fill("2026-12-12");
    await timeA.getByLabel("Minutos").fill("45");
    await timeA.getByLabel("Nota (opcional)").fill(noteA);
    await timeA.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(pageA.getByText(noteA, { exact: true })).toBeVisible({ timeout: 10000 });

    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await loginAsTestUserB(pageB);
    await pageB.goto("/tareas");
    await expect(pageB.getByRole("heading", { name: "Tareas" }).first()).toBeVisible({
      timeout: 10000,
    });
    await expect(pageB.getByText(noteA, { exact: true })).toHaveCount(0);
    await expect(
      pageB.locator("section", { has: pageB.getByRole("heading", { name: "Registrar tiempo" }) }).getByRole("option", { name: titleA }),
    ).toHaveCount(0);
    await createTask(pageB, titleB);
    const timeB = pageB.locator("section", { has: pageB.getByRole("heading", { name: "Registrar tiempo" }) });
    await timeB.getByLabel("Tarea").selectOption({ label: titleB });
    await timeB.getByLabel("Fecha").fill("2026-12-12");
    await timeB.getByLabel("Minutos").fill("15");
    await timeB.getByLabel("Nota (opcional)").fill(noteB);
    await timeB.getByRole("button", { name: "Registrar tiempo" }).click();
    await expect(pageB.getByText(noteB, { exact: true })).toBeVisible({ timeout: 10000 });

    await pageA.reload();
    await expect(pageA.getByText(noteA, { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(pageA.getByText(noteB, { exact: true })).toHaveCount(0);

    await ctxA.close();
    await ctxB.close();
  });
});
