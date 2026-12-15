/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BACKEND_NOT_CONFIGURED_CODE,
  createAmplifyBackendClient,
  createBackendClientFromShape,
  getBackendConfigStatus,
  readBackendEnv,
  toBackendError,
} from "./amplifyBackendClient.ts";
import type { SdkClientShape, SdkDataEnvelope, SdkQueryShape } from "./amplifyBackendClient.ts";

/**
 * Pruebas unitarias del adaptador Amplify (sin red, con mocks).
 * Se ejecutan con: `node --test src/lib/amplifyBackendClient.test.ts`
 * (Node 22.18+ aplica type-stripping; no requiere compilación ni deps).
 */

type MutableEnvelope = {
  data: unknown;
  error: { message: string; code?: string } | null;
  status?: number;
};

class FakeQuery {
  calls: Array<string> = [];
  private result: MutableEnvelope;

  constructor(result: MutableEnvelope) {
    this.result = result;
  }

  select(columns?: string): this {
    this.calls.push(`select:${columns ?? ""}`);
    return this;
  }

  eq(column: string, value: unknown): this {
    this.calls.push(`eq:${column}=${String(value)}`);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    this.calls.push(`order:${column}:${String(options?.ascending ?? true)}`);
    return this;
  }

  limit(count: number): this {
    this.calls.push(`limit:${count}`);
    return this;
  }

  range(from: number, to: number): this {
    this.calls.push(`range:${from}-${to}`);
    return this;
  }

  insert(values: unknown): this {
    this.calls.push(`insert:${JSON.stringify(values)}`);
    return this;
  }

  update(values: unknown): this {
    this.calls.push(`update:${JSON.stringify(values)}`);
    return this;
  }

  delete(): this {
    this.calls.push("delete");
    return this;
  }

  single(): Promise<MutableEnvelope> {
    this.calls.push("single");
    return Promise.resolve(this.result);
  }

  maybeSingle(): Promise<MutableEnvelope> {
    this.calls.push("maybeSingle");
    return Promise.resolve(this.result);
  }

  then<TResult1 = SdkDataEnvelope, TResult2 = never>(
    onfulfilled?: ((value: SdkDataEnvelope) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    this.calls.push("await");
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

function mockSdk(options?: {
  session?: { user: { id: string; email?: string } } | null;
  sessionError?: { message: string; code?: string } | null;
  signInError?: { message: string; code?: string } | null;
  failSignInWith?: unknown;
  signOutError?: { message: string; code?: string } | null;
  queryResult?: MutableEnvelope;
  rpcResult?: MutableEnvelope;
  failWith?: unknown;
}): {
  sdk: SdkClientShape;
  queries: Array<FakeQuery>;
  rpcCalls: Array<unknown>;
  signInCalls: Array<string>;
  storeListeners: Array<(state: unknown) => void>;
  unsubscribed: { count: number };
} {
  const queries: Array<FakeQuery> = [];
  const rpcCalls: Array<unknown> = [];
  const signInCalls: Array<string> = [];
  const storeListeners: Array<(state: unknown) => void> = [];
  const unsubscribed = { count: 0 };
  const queryResult = options?.queryResult ?? { data: [], error: null };
  const sdk: SdkClientShape = {
    auth: {
      getSession: () =>
        Promise.resolve({
          data: { session: options?.session ?? null },
          error: options?.sessionError ?? null,
        }),
      signIn: {
        email: (params: { email: string; password: string }) => {
          signInCalls.push(params.email);
          if (options?.failSignInWith !== undefined) throw options.failSignInWith;
          void params.password;
          return Promise.resolve({ data: null, error: options?.signInError ?? null });
        },
      },
      signOut: () => Promise.resolve({ error: options?.signOutError ?? null }),
      $store: {
        subscribe: (listener: (state: unknown) => void) => {
          storeListeners.push(listener);
          return () => {
            unsubscribed.count += 1;
          };
        },
      },
    },
    from: (table: string) => {
      if (options?.failWith !== undefined) throw options.failWith;
      const query = new FakeQuery(queryResult);
      query.calls.push(`from:${table}`);
      queries.push(query);
      return query as unknown as SdkQueryShape;
    },
    rpc: (fn: string, args?: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return Promise.resolve(options?.rpcResult ?? { data: null, error: null });
    },
  };
  return { sdk, queries, rpcCalls, signInCalls, storeListeners, unsubscribed };
}

void describe("sin configuración", () => {
  void it("todos los métodos devuelven BACKEND_NOT_CONFIGURED", async () => {
    const client = createBackendClientFromShape(null);
    const results = await Promise.all([
      client.getSession(),
      client.signIn("a@example.com", "secreto"),
      client.signOut(),
      client.list("objectives"),
      client.getById("objectives", 1),
      client.insert("objectives", { key: "k" }),
      client.update("objectives", 1, { title: "t" }),
      client.remove("objectives", 1),
      client.rpc("change_application_status", {}),
    ]);
    for (const result of results) {
      assert.equal(result.error?.code, BACKEND_NOT_CONFIGURED_CODE);
      assert.equal(result.data ?? null, null);
    }
  });
});

void describe("subscribeSessionChange", () => {
  void it("notifica presencia de sesión y cancela la suscripción", () => {
    const { sdk, storeListeners, unsubscribed } = mockSdk({});
    const seen: Array<boolean> = [];
    const client = createBackendClientFromShape(sdk);
    const unsubscribe = client.subscribeSessionChange((hasSession) => {
      seen.push(hasSession);
    });
    assert.equal(storeListeners.length, 1);
    storeListeners[0]({ data: { session: { id: "s1" }, user: { id: "u1" } } });
    storeListeners[0]({ data: { session: null, user: null } });
    storeListeners[0]({ data: null });
    storeListeners[0](null);
    assert.deepEqual(seen, [true, false, false, false]);
    unsubscribe();
    assert.equal(unsubscribed.count, 1);
  });

  void it("sin SDK o sin store devuelve noop", () => {
    assert.equal(typeof createBackendClientFromShape(null).subscribeSessionChange(() => {}), "function");
    const sdk = mockSdk({}).sdk;
    const shape = sdk as unknown as { auth: { $store?: unknown } };
    delete shape.auth.$store;
    const seen: Array<boolean> = [];
    const unsubscribe = createBackendClientFromShape(sdk).subscribeSessionChange((h) => {
      seen.push(h);
    });
    unsubscribe();
    assert.deepEqual(seen, []);
  });
});

void describe("signIn", () => {
  void it("login exitoso devuelve la identidad del usuario autenticado", async () => {
    const { sdk, signInCalls } = mockSdk({
      session: { user: { id: "user-1", email: "a@example.com" } },
    });
    const result = await createBackendClientFromShape(sdk).signIn("a@example.com", "secreto");
    assert.equal(result.error, null);
    assert.deepEqual(result.data, { userId: "user-1", email: "a@example.com" });
    assert.deepEqual(signInCalls, ["a@example.com"]);
  });

  void it("credenciales inválidas propagan el código del backend", async () => {
    const { sdk } = mockSdk({
      signInError: { message: "Invalid email or password", code: "invalid_credentials" },
      session: { user: { id: "user-1" } },
    });
    const result = await createBackendClientFromShape(sdk).signIn("a@example.com", "mal");
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "invalid_credentials");
  });

  void it("error de red durante el login se traduce sin ocultar", async () => {
    const { sdk } = mockSdk({ failSignInWith: new TypeError("fetch failed") });
    const result = await createBackendClientFromShape(sdk).signIn("a@example.com", "secreto");
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "UNKNOWN");
  });

  void it("login ok sin sesión establecida devuelve AUTH_NO_SESSION", async () => {
    const { sdk } = mockSdk({ session: null });
    const result = await createBackendClientFromShape(sdk).signIn("a@example.com", "secreto");
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "AUTH_NO_SESSION");
  });
});

void describe("sesión", () => {
  void it("mapea el usuario autenticado", async () => {
    const { sdk } = mockSdk({ session: { user: { id: "user-1", email: "a@example.com" } } });
    const result = await createBackendClientFromShape(sdk).getSession();
    assert.equal(result.error, null);
    assert.deepEqual(result.data, { userId: "user-1", email: "a@example.com" });
  });

  void it("email ausente se traduce a null", async () => {
    const { sdk } = mockSdk({ session: { user: { id: "user-1" } } });
    const result = await createBackendClientFromShape(sdk).getSession();
    assert.equal(result.error, null);
    assert.deepEqual(result.data, { userId: "user-1", email: null });
  });

  void it("sin sesión devuelve null sin error (no inventa identidad)", async () => {
    const { sdk } = mockSdk({ session: null });
    const result = await createBackendClientFromShape(sdk).getSession();
    assert.equal(result.error, null);
    assert.equal(result.data, null);
  });

  void it("propaga el error de auth con su código", async () => {
    const { sdk } = mockSdk({
      sessionError: { message: "Invalid session", code: "session_expired" },
    });
    const result = await createBackendClientFromShape(sdk).getSession();
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "session_expired");
  });

  void it("signOut ok y con error", async () => {
    const ok = await createBackendClientFromShape(mockSdk({}).sdk).signOut();
    assert.equal(ok.error, null);
    const bad = await createBackendClientFromShape(
      mockSdk({ signOutError: { message: "No session", code: "session_not_found" } }).sdk,
    ).signOut();
    assert.equal(bad.error?.code, "session_not_found");
  });
});

void describe("consultas", () => {
  void it("list aplica order/limit/offset y devuelve filas", async () => {
    const rows = [{ id: 1 }];
    const { sdk, queries } = mockSdk({ queryResult: { data: rows, error: null, status: 200 } });
    const result = await createBackendClientFromShape(sdk).list("objectives", {
      orderBy: "sort_order",
      ascending: false,
      limit: 10,
      offset: 20,
    });
    assert.equal(result.error, null);
    assert.deepEqual(result.data, rows);
    assert.deepEqual(queries[0].calls, [
      "from:objectives",
      "select:*",
      "order:sort_order:false",
      "range:20-29",
      "await",
    ]);
  });

  void it("list sin parámetros solo selecciona", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: [], error: null } });
    const result = await createBackendClientFromShape(sdk).list("objectives");
    assert.equal(result.error, null);
    assert.deepEqual(result.data, []);
    assert.deepEqual(queries[0].calls, ["from:objectives", "select:*", "await"]);
  });

  void it("list traduce error PostgREST con código y estado", async () => {
    const { sdk } = mockSdk({
      queryResult: { data: null, error: { message: "RLS denied", code: "42501" }, status: 403 },
    });
    const result = await createBackendClientFromShape(sdk).list("objectives");
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "42501");
    assert.equal(result.error?.status, 403);
  });

  void it("getById usa eq + maybeSingle y null sin error si no hay fila", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: null, error: null } });
    const result = await createBackendClientFromShape(sdk).getById("objectives", 7);
    assert.equal(result.error, null);
    assert.equal(result.data, null);
    assert.deepEqual(queries[0].calls, ["from:objectives", "select:*", "eq:id=7", "maybeSingle"]);
  });

  void it("fallo de red se traduce sin ocultar", async () => {
    const { sdk } = mockSdk({ failWith: new TypeError("fetch failed") });
    const result = await createBackendClientFromShape(sdk).list("objectives");
    assert.equal(result.data, null);
    assert.equal(result.error?.code, "UNKNOWN");
    assert.match(result.error?.message ?? "", /fetch failed/);
  });
});

void describe("escrituras", () => {
  void it("insert envía los valores tal cual (sin owner_id inyectado)", async () => {
    const row = { id: 3, key: "empleo" };
    const { sdk, queries } = mockSdk({ queryResult: { data: row, error: null, status: 201 } });
    const result = await createBackendClientFromShape(sdk).insert("objectives", { key: "empleo" });
    assert.equal(result.error, null);
    assert.deepEqual(result.data, row);
    assert.deepEqual(queries[0].calls, [
      "from:objectives",
      'insert:{"key":"empleo"}',
      "select:",
      "single",
    ]);
  });

  void it("update filtra por id", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: { id: 2 }, error: null } });
    await createBackendClientFromShape(sdk).update("objectives", 2, { title: "Nuevo" });
    assert.deepEqual(queries[0].calls, [
      "from:objectives",
      'update:{"title":"Nuevo"}',
      "eq:id=2",
      "select:",
      "single",
    ]);
  });

  void it("remove filtra por id", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: null, error: null } });
    const result = await createBackendClientFromShape(sdk).remove("objectives", 9);
    assert.equal(result.error, null);
    assert.deepEqual(queries[0].calls, ["from:objectives", "delete", "eq:id=9", "await"]);
  });

  void it("rpc pasa función y argumentos", async () => {
    const payload = { application: { id: 1 }, deduplicated: false };
    const args = { p_application_id: 1 };
    const { sdk, rpcCalls } = mockSdk({ rpcResult: { data: payload, error: null } });
    const result = await createBackendClientFromShape(sdk).rpc("change_application_status", args);
    assert.equal(result.error, null);
    assert.deepEqual(result.data, payload);
    assert.deepEqual(rpcCalls, [{ fn: "change_application_status", args }]);
  });

  void it("rpc traduce error de transición", async () => {
    const { sdk } = mockSdk({
      rpcResult: { data: null, error: { message: "invalid transition", code: "23514" } },
    });
    const result = await createBackendClientFromShape(sdk).rpc("change_application_status", {});
    assert.equal(result.error?.code, "23514");
  });
});

void describe("factoría", () => {
  void it("construir con overrides no hace red ni lanza", () => {
    const client = createAmplifyBackendClient({
      backendUrl: "http://localhost:3001",
      publishableKey: "test-publishable-key",
    });
    for (const method of ["getSession", "signIn", "signOut", "list", "getById", "insert", "update", "remove", "rpc"] as const) {
      assert.equal(typeof client[method], "function");
    }
  });
});

void describe("paginación y configuración", () => {
  void it("limit solo usa limit y order por defecto es ascendente", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: [], error: null } });
    await createBackendClientFromShape(sdk).list("objectives", {
      orderBy: "sort_order",
      limit: 5,
    });
    assert.deepEqual(queries[0].calls, [
      "from:objectives",
      "select:*",
      "order:sort_order:true",
      "limit:5",
      "await",
    ]);
  });

  void it("offset solo usa range acotado documentado", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: [], error: null } });
    await createBackendClientFromShape(sdk).list("objectives", { offset: 10 });
    assert.deepEqual(queries[0].calls, ["from:objectives", "select:*", "range:10-1009", "await"]);
  });

  void it("getById acepta id de texto", async () => {
    const { sdk, queries } = mockSdk({ queryResult: { data: null, error: null } });
    await createBackendClientFromShape(sdk).getById("profiles", "user-1");
    assert.deepEqual(queries[0].calls, ["from:profiles", "select:*", "eq:id=user-1", "maybeSingle"]);
  });

  void it("getSession con data nula devuelve anónimo sin error", async () => {
    const sdk = mockSdk({}).sdk;
    const broken = sdk as unknown as {
      auth: { getSession(): Promise<{ data: null; error: null }> };
    };
    broken.auth.getSession = () => Promise.resolve({ data: null, error: null });
    const result = await createBackendClientFromShape(sdk).getSession();
    assert.equal(result.error, null);
    assert.equal(result.data, null);
  });

  void it("lee configuración del entorno y detecta ausencia", async () => {
    const savedUrl = process.env.AMPLIFY_BACKEND_URL;
    const savedKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
    try {
      delete process.env.AMPLIFY_BACKEND_URL;
      delete process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
      assert.deepEqual(readBackendEnv(), { backendUrl: null, publishableKey: null });
      assert.equal(getBackendConfigStatus().configured, false);
      const missing = createAmplifyBackendClient();
      const result = await missing.list("objectives");
      assert.equal(result.error?.code, BACKEND_NOT_CONFIGURED_CODE);
      process.env.AMPLIFY_BACKEND_URL = "http://localhost:3001";
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = "test-key";
      assert.deepEqual(readBackendEnv(), {
        backendUrl: "http://localhost:3001",
        publishableKey: "test-key",
      });
      assert.equal(getBackendConfigStatus().configured, true);
      assert.equal(getBackendConfigStatus().backendUrl, "http://localhost:3001");
    } finally {
      if (savedUrl === undefined) delete process.env.AMPLIFY_BACKEND_URL;
      else process.env.AMPLIFY_BACKEND_URL = savedUrl;
      if (savedKey === undefined) delete process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
      else process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY = savedKey;
    }
  });
});

void describe("toBackendError", () => {  void it("mapea Error y valores desconocidos", () => {
    assert.deepEqual(toBackendError(new Error("boom")), { code: "UNKNOWN", message: "boom" });
    assert.deepEqual(toBackendError(null), { code: "UNKNOWN", message: "null" });
    assert.deepEqual(toBackendError({ message: "m", code: "c", status: 500 }), {
      code: "c",
      message: "m",
      status: 500,
    });
  });
});
