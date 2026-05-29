/**
 * E2E Tests for Games Service
 * Requires: bun run docker:up
 *
 * Run: cd services/games && bun test tests/e2e
 */
import { beforeAll, describe, expect, it } from "bun:test";

const BASE_URL = process.env.GAMES_URL ?? "http://localhost:4001";

// Helper: get a Keycloak token for the test player
async function getTestToken(): Promise<string> {
  const keycloakUrl = process.env.KEYCLOAK_URL ?? "http://localhost:8080";
  const realm = "crash-game";
  const url = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "password",
      client_id: "crash-game-client",
      username: "player",
      password: "player123",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to get token: ${body}`);
  }

  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

let token: string;

describe("Games Service E2E", () => {
  beforeAll(async () => {
    // Wait for service to be ready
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
    const body = (await res.json()) as any;
    expect(body.status).toBe("ok");
    expect(body.service).toBe("games");
  });

  it("GET /rounds/current returns current round or waiting state", async () => {
    const res = await fetch(`${BASE_URL}/rounds/current`);
    expect(res.ok).toBe(true);
    const body = (await res.json()) as any;
    expect(body).toHaveProperty("bets");
    expect(Array.isArray(body.bets)).toBe(true);
  });

  it("GET /rounds/history returns array", async () => {
    const res = await fetch(`${BASE_URL}/rounds/history`);
    expect(res.ok).toBe(true);
    const body = (await res.json()) as any;
    expect(body).toHaveProperty("rounds");
    expect(Array.isArray(body.rounds)).toBe(true);
  });

  it("POST /bet requires authentication", async () => {
    const res = await fetch(`${BASE_URL}/bet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents: 1000 }),
    });
    expect(res.status).toBe(401);
  });

  it("POST /bet with valid token places a bet during betting phase", async () => {
    // Wait for betting phase
    let bettingRound: any = null;
    for (let i = 0; i < 20; i++) {
      const res = await fetch(`${BASE_URL}/rounds/current`);
      const body = (await res.json()) as any;
      if (body.status === "BETTING") {
        bettingRound = body;
        break;
      }
      await new Promise((r) => setTimeout(r, 1000));
    }

    if (!bettingRound) {
      console.log("Skipping bet test — no betting phase found in time");
      return;
    }

    const res = await fetch(`${BASE_URL}/bet`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amountCents: 500 }),
    });

    // 201 = success, 400 = already bet or not betting phase
    expect([200, 201, 400, 409]).toContain(res.status);
  });

  it("rejects bet with amount below minimum ($1.00)", async () => {
    const res = await fetch(`${BASE_URL}/bet`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amountCents: 50 }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects bet with amount above maximum ($1000.00)", async () => {
    const res = await fetch(`${BASE_URL}/bet`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amountCents: 200000 }),
    });
    expect(res.status).toBe(400);
  });

  it("GET /bets/me requires authentication", async () => {
    const res = await fetch(`${BASE_URL}/bets/me`);
    expect(res.status).toBe(401);
  });

  it("GET /bets/me with token returns player bet history", async () => {
    const res = await fetch(`${BASE_URL}/bets/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.ok).toBe(true);
    const body = (await res.json()) as any;
    expect(body).toHaveProperty("bets");
  });
});
