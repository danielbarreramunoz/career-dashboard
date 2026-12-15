/// <reference types="node" />
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isSessionDead, resolveAuthGate } from "./authGate.ts";

/**
 * Decisiones de la guardia de rutas (puras, sin React).
 * Se ejecutan con: `node --test src/lib/authGate.test.ts`
 */

void describe("isSessionDead", () => {
  void it("sesión muerta: códigos oficiales y 401", () => {
    for (const code of ["invalid_credential", "session_expired", "session_not_found", "AUTH_NO_SESSION"]) {
      assert.equal(isSessionDead({ code, message: "x" }), true, code);
    }
    assert.equal(isSessionDead({ code: "other", message: "x", status: 401 }), true);
  });

  void it("recuperable: red y errores desconocidos", () => {
    assert.equal(isSessionDead({ code: "UNKNOWN", message: "fetch failed" }), false);
    assert.equal(isSessionDead({ code: "THROTTLED", message: "x", status: 429 }), false);
    assert.equal(isSessionDead({ code: "42501", message: "RLS", status: 403 }), false);
    assert.equal(isSessionDead({ code: "BACKEND_NOT_CONFIGURED", message: "x" }), false);
  });
});

void describe("resolveAuthGate", () => {
  void it("loading nunca muestra contenido privado", () => {
    assert.equal(resolveAuthGate("loading", null), "loading");
    assert.equal(resolveAuthGate("loading", { code: "UNKNOWN", message: "x" }), "loading");
  });

  void it("autenticado siempre pasa", () => {
    assert.equal(resolveAuthGate("authenticated", null), "allow");
    assert.equal(
      resolveAuthGate("authenticated", { code: "UNKNOWN", message: "x" }),
      "allow",
    );
  });

  void it("anónimo va a login", () => {
    assert.equal(resolveAuthGate("anonymous", null), "login");
  });

  void it("error con sesión muerta va a login", () => {
    assert.equal(resolveAuthGate("error", { code: "session_expired", message: "x" }), "login");
    assert.equal(resolveAuthGate("error", { code: "invalid_credential", message: "x" }), "login");
    assert.equal(resolveAuthGate("error", { code: "c", message: "x", status: 401 }), "login");
  });

  void it("error de red ofrece reintentar", () => {
    assert.equal(resolveAuthGate("error", { code: "UNKNOWN", message: "fetch failed" }), "retry");
    assert.equal(resolveAuthGate("error", null), "retry");
  });
});
