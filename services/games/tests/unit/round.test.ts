import { describe, expect, it } from "bun:test";
import { Bet } from "../../src/domain/bet/bet.entity";
import { BetStatus } from "../../src/domain/bet/bet-status.enum";
import { Round } from "../../src/domain/round/round.aggregate";
import { RoundStatus } from "../../src/domain/round/round-status.enum";
import { ProvablyFair } from "../../src/domain/shared/provably-fair";

const makeRound = (overrides?: Partial<Parameters<typeof Round.create>[0]>) =>
  Round.create({
    id: "round-1",
    serverSeed: "test-server-seed",
    publicSeed: "test-public-seed",
    crashPoint: 2.5,
    ...overrides,
  });

const makeBet = (
  overrides?: Partial<{ id: string; playerId: string; amountCents: bigint }>,
) =>
  Bet.create({
    id: overrides?.id ?? "bet-1",
    roundId: "round-1",
    playerId: overrides?.playerId ?? "player-1",
    playerName: "TestPlayer",
    amountCents: overrides?.amountCents ?? 1000n,
  });

describe("Round aggregate", () => {
  it("starts in BETTING status", () => {
    const round = makeRound();
    expect(round.status).toBe(RoundStatus.BETTING);
    expect(round.isBetting).toBe(true);
  });

  it("rejects crash point below 1", () => {
    expect(() => makeRound({ crashPoint: 0.5 })).toThrow();
  });

  it("accepts a bet during betting phase", () => {
    const round = makeRound();
    const bet = makeBet();
    round.placeBet(bet);
    expect(round.bets).toHaveLength(1);
  });

  it("rejects bet when round is running", () => {
    const round = makeRound();
    const bet = makeBet();
    round.placeBet(bet);
    round.start();
    const bet2 = makeBet({ id: "bet-2", playerId: "player-2" });
    expect(() => round.placeBet(bet2)).toThrow("not in betting phase");
  });

  it("prevents duplicate bet from same player", () => {
    const round = makeRound();
    round.placeBet(makeBet());
    expect(() => round.placeBet(makeBet({ id: "bet-99" }))).toThrow(
      "already has an active bet",
    );
  });

  it("transitions to RUNNING on start(), activating all pending bets", () => {
    const round = makeRound();
    round.placeBet(makeBet());
    round.start();
    expect(round.status).toBe(RoundStatus.RUNNING);
    expect(round.bets[0].status).toBe(BetStatus.ACTIVE);
  });

  it("allows cash out during running phase", () => {
    const round = makeRound();
    round.placeBet(makeBet());
    round.start();
    const bet = round.cashOutBet("bet-1", 1.5);
    expect(bet.status).toBe(BetStatus.CASHED_OUT);
    expect(bet.cashOutMultiplier).toBe(1.5);
    expect(bet.payoutCents).toBe(1500n);
  });

  it("transitions to CRASHED on crash(), losing active bets", () => {
    const round = makeRound();
    round.placeBet(makeBet());
    round.start();
    round.crash();
    expect(round.status).toBe(RoundStatus.CRASHED);
    expect(round.bets[0].status).toBe(BetStatus.LOST);
  });

  it("preserves cashed-out bets when round crashes", () => {
    const round = makeRound();
    round.placeBet(makeBet());
    round.start();
    round.cashOutBet("bet-1", 1.5);
    round.crash();
    expect(round.bets[0].status).toBe(BetStatus.CASHED_OUT);
  });

  it("emits RoundCrashedEvent with loser bet IDs", () => {
    const round = makeRound();
    round.placeBet(makeBet({ id: "bet-1", playerId: "p1" }));
    round.placeBet(makeBet({ id: "bet-2", playerId: "p2" }));
    round.start();
    round.cashOutBet("bet-1", 1.2);
    round.crash();
    const events = round.pullEvents();
    const crashEvent = events.find(
      (e) => e.eventName === "round.crashed",
    ) as any;
    expect(crashEvent).toBeDefined();
    expect(crashEvent.loserBetIds).toContain("bet-2");
    expect(crashEvent.loserBetIds).not.toContain("bet-1");
  });

  it("cannot start a round that is already running", () => {
    const round = makeRound();
    round.start();
    expect(() => round.start()).toThrow();
  });

  it("cannot crash a round that is not running", () => {
    const round = makeRound();
    expect(() => round.crash()).toThrow();
  });
});

describe("Bet entity", () => {
  it("enforces minimum bet of 100 cents", () => {
    expect(() => makeBet({ amountCents: 50n })).toThrow("Minimum bet");
  });

  it("enforces maximum bet of 100000 cents", () => {
    expect(() => makeBet({ amountCents: 200000n })).toThrow("Maximum bet");
  });

  it("calculates payout correctly using integer math", () => {
    const bet = makeBet({ amountCents: 1000n });
    const round = makeRound();
    round.placeBet(bet);
    round.start();
    bet.cashOut(2.5);
    // 1000 * 2.5 = 2500 exactly
    expect(bet.payoutCents).toBe(2500n);
  });

  it("emits BetPlacedEvent on creation", () => {
    const bet = makeBet();
    const events = bet.pullEvents();
    expect(events).toHaveLength(1);
    expect(events[0].eventName).toBe("bet.placed");
  });

  it("emits CashoutRequestedEvent on cash out", () => {
    const bet = makeBet();
    const round = makeRound();
    round.placeBet(bet);
    round.start();
    bet.cashOut(2.0);
    const events = bet.pullEvents();
    expect(events.some((e) => e.eventName === "cashout.requested")).toBe(true);
  });

  it("cannot cash out a lost bet", () => {
    const bet = makeBet();
    const round = makeRound();
    round.placeBet(bet);
    round.start();
    round.crash();
    expect(() => bet.cashOut(1.5)).toThrow();
  });
});

describe("ProvablyFair", () => {
  it("computes deterministic crash point from given seeds", () => {
    const server = "abc123server";
    const pub = "def456public";
    const cp1 = ProvablyFair.computeCrashPoint(server, pub);
    const cp2 = ProvablyFair.computeCrashPoint(server, pub);
    expect(cp1).toBe(cp2);
  });

  it("crash point is always >= 1.0", () => {
    for (let i = 0; i < 50; i++) {
      const s = ProvablyFair.generateServerSeed();
      const p = ProvablyFair.generatePublicSeed();
      expect(ProvablyFair.computeCrashPoint(s, p)).toBeGreaterThanOrEqual(1.0);
    }
  });

  it("verifies a round with correct seeds", () => {
    const server = ProvablyFair.generateServerSeed();
    const pub = ProvablyFair.generatePublicSeed();
    const cp = ProvablyFair.computeCrashPoint(server, pub);
    expect(ProvablyFair.verifyRound(server, pub, cp)).toBe(true);
  });

  it("fails verification with wrong crash point", () => {
    const server = ProvablyFair.generateServerSeed();
    const pub = ProvablyFair.generatePublicSeed();
    const cp = ProvablyFair.computeCrashPoint(server, pub);
    expect(ProvablyFair.verifyRound(server, pub, cp + 1)).toBe(false);
  });

  it("generates different seeds each time", () => {
    const s1 = ProvablyFair.generateServerSeed();
    const s2 = ProvablyFair.generateServerSeed();
    expect(s1).not.toBe(s2);
  });
});
