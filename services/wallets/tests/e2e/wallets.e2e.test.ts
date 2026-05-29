/**
 * E2E Tests for Wallets Service
 * Requires: bun run docker:up
 */
import { describe, it, expect, beforeAll } from "bun:test";

const BASE_URL = process.env.WALLETS_URL ?? "http://localhost:4002";

async function getTestToken(): Promise<string> {
  const keycloakUrl = process.env.KEYCLOAK_URL ?? "http://localhost:8080";
  const res = await fetch(
    `${keycloakUrl}/realms/crash-game/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "password",
        client_id: "crash-game-client",
        username: "player",
        password: "player123",
      }),
    },
  );
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

let token: string;

describe("Wallets Service E2E", () => {
  beforeAll(async () => {
    let retries = 10;
    while (retries > 0) {
      try {
        const res = await fetch(`${BASE_URL}/health`);
        if (res.ok) break;
      } catch {}
      retries--;
      await new Promise((r) => setTimeout(r, 2000));
    }
    token = await getTestToken();
  });

  it("GET /health returns ok", async () => {
    const res = await fetch(`${BASE_URL}/health`);
    expect(res.ok).toBe(true);
    const body = await res.json() as any;
    expect(body.status).toBe("ok");
  });

  it("POST / requires authentication", async () => {
    const res = await fetch(`${BASE_URL}/`, { method: "POST" });
    expect(res.status).toBe(401);
  });

  it("POST / creates wallet for player", async () => {
    const res = await fetch(`${BASE_URL}/`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` },
    });
    // 201 = created, 409 = already exists (idempotent)
    expect([200, 201, 409]).toContain(res.status);
    if (res.ok) {
      const body = await res.json() as any;
      expect(body).toHaveProperty("walletId");
      expect(body).toHaveProperty("balanceCents");
    }
  });

  it("GET /me returns wallet with balance as string (no float)", async () => {
    const res = await fetch(`${BASE_URL}/me`, {
      headers: { "Authorization": `Bearer ${token}` },
    });
    expect(res.ok).toBe(true);
    const body = await res.json() as any;
    expect(typeof body.balanceCents).toBe("string");
    // Must parse as integer, not float
    const parsed = parseInt(body.balanceCents);
    expect(Number.isInteger(parsed)).toBe(true);
    expect(parsed).toBeGreaterThanOrEqual(0);
  });

  it("GET /me requires authentication", async () => {
    const res = await fetch(`${BASE_URL}/me`);
    expect(res.status).toBe(401);
  });
});
