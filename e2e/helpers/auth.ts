import { expect, type Page } from "@playwright/test";

/**
 * Autenticación en E2E con el usuario local de prueba (A).
 *
 * Las credenciales NUNCA viven en el repo: se leen de `E2E_TEST_EMAIL` y
 * `E2E_TEST_PASSWORD`, que el ejecutor define fuera del repositorio
 * (p. ej. desde los temporales de E2.6.2). Sin ellas, los tests que
 * requieren sesión se omiten con motivo explícito.
 */

export function testCredentials(): { email: string; password: string } | null {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

/** Credenciales del usuario B (intruso para pruebas de aislamiento). */
export function testCredentialsB(): { email: string; password: string } | null {
  const email = process.env.E2E_TEST_B_EMAIL;
  const password = process.env.E2E_TEST_B_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

/** Motivo estándar para `test.skip` cuando faltan credenciales. */
export const SKIP_NO_CREDS =
  "requiere E2E_TEST_EMAIL y E2E_TEST_PASSWORD (usuario local A)";

/** Inicia sesión y deja la página autenticada en "/". Contexto fresco = sin sesión previa. */
export async function loginAsTestUser(page: Page): Promise<void> {
  const creds = testCredentials();
  if (!creds) throw new Error(`loginAsTestUser: ${SKIP_NO_CREDS}`);
  await loginWith(page, creds.email, creds.password);
}

/** Inicia sesión con el usuario B (aislamiento). */
export async function loginAsTestUserB(page: Page): Promise<void> {
  const creds = testCredentialsB();
  if (!creds) throw new Error(`loginAsTestUserB: ${SKIP_NO_CREDS_B}`);
  await loginWith(page, creds.email, creds.password);
}

export const SKIP_NO_CREDS_B =
  "requiere E2E_TEST_B_EMAIL y E2E_TEST_B_PASSWORD (usuario local B)";

async function loginWith(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("/", { timeout: 15000 });
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible({ timeout: 10000 });
}

/** Cierra la sesión desde el header; la app redirige a /login. */
export async function logout(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Salir" }).click();
  await page.waitForURL("**/login", { timeout: 10000 });
}
