import { describe, it, expect } from "bun:test";
import { Wallet } from "../../src/domain/wallet/wallet.aggregate";
import { Money } from "../../src/domain/wallet/money.value-object";

const makeWallet = (balanceCents = 10000n) =>
  Wallet.create({ id: "wallet-1", playerId: "player-1", initialBalanceCents: balanceCents });

describe("Money value object", () => {
  it("creates from cents", () => {
    const m = Money.fromCents(1000n);
    expect(m.cents).toBe(1000n);
  });

  it("rejects negative amounts", () => {
    expect(() => Money.fromCents(-1n)).toThrow("negative");
  });

  it("adds two amounts correctly", () => {
    const a = Money.fromCents(500n);
    const b = Money.fromCents(300n);
    expect(a.add(b).cents).toBe(800n);
  });

  it("subtracts amounts correctly", () => {
    const a = Money.fromCents(1000n);
    const b = Money.fromCents(400n);
    expect(a.subtract(b).cents).toBe(600n);
  });

  it("throws on insufficient funds during subtraction", () => {
    const a = Money.fromCents(100n);
    const b = Money.fromCents(200n);
    expect(() => a.subtract(b)).toThrow("Insufficient");
  });

  it("correctly compares amounts", () => {
    const a = Money.fromCents(500n);
    const b = Money.fromCents(300n);
    expect(a.isGreaterThanOrEqual(b)).toBe(true);
    expect(b.isGreaterThanOrEqual(a)).toBe(false);
    expect(a.isGreaterThanOrEqual(Money.fromCents(500n))).toBe(true);
  });

  it("uses integer math — no floating point drift", () => {
    // 0.1 + 0.2 === 0.3 problem in floating point, but not in bigint
    const a = Money.fromCents(10n); // $0.10
    const b = Money.fromCents(20n); // $0.20
    const result = a.add(b);
    expect(result.cents).toBe(30n); // exactly $0.30, not 0.30000000000000004
  });
});

describe("Wallet aggregate", () => {
  it("creates with correct initial balance", () => {
    const wallet = makeWallet(10000n);
    expect(wallet.balanceCents).toBe(10000n);
  });

  it("debits balance correctly", () => {
    const wallet = makeWallet(10000n);
    wallet.debit(3000n);
    expect(wallet.balanceCents).toBe(7000n);
  });

  it("rejects debit when balance is insufficient", () => {
    const wallet = makeWallet(1000n);
    expect(() => wallet.debit(2000n)).toThrow("Insufficient funds");
  });

  it("balance never goes negative", () => {
    const wallet = makeWallet(500n);
    expect(() => wallet.debit(501n)).toThrow();
    expect(wallet.balanceCents).toBe(500n); // unchanged
  });

  it("credits balance correctly", () => {
    const wallet = makeWallet(5000n);
    wallet.credit(2500n);
    expect(wallet.balanceCents).toBe(7500n);
  });

  it("rejects zero or negative credit", () => {
    const wallet = makeWallet(5000n);
    expect(() => wallet.credit(0n)).toThrow();
    expect(() => wallet.credit(-100n)).toThrow();
  });

  it("handles multiple operations correctly", () => {
    const wallet = makeWallet(10000n);
    wallet.debit(3000n);   // 7000
    wallet.credit(1500n);  // 8500
    wallet.debit(4000n);   // 4500
    expect(wallet.balanceCents).toBe(4500n);
  });

  it("reconstitutes from persisted data", () => {
    const wallet = Wallet.reconstitute({
      id: "w1",
      playerId: "p1",
      balanceCents: 9999n,
    });
    expect(wallet.balanceCents).toBe(9999n);
    expect(wallet.playerId).toBe("p1");
  });
});
