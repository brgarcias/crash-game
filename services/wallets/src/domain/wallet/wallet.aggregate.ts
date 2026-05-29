import { Money } from "./money.value-object";

export class Wallet {
  readonly id: string;
  readonly playerId: string;
  private _balance: Money;

  private constructor(params: {
    id: string;
    playerId: string;
    balance: Money;
  }) {
    this.id = params.id;
    this.playerId = params.playerId;
    this._balance = params.balance;
  }

  static create(params: {
    id: string;
    playerId: string;
    initialBalanceCents: bigint;
  }): Wallet {
    return new Wallet({
      id: params.id,
      playerId: params.playerId,
      balance: Money.fromCents(params.initialBalanceCents),
    });
  }

  static reconstitute(params: {
    id: string;
    playerId: string;
    balanceCents: bigint;
  }): Wallet {
    return new Wallet({
      id: params.id,
      playerId: params.playerId,
      balance: Money.fromCents(params.balanceCents),
    });
  }

  debit(amountCents: bigint): void {
    const amount = Money.fromCents(amountCents);
    if (!this._balance.isGreaterThanOrEqual(amount)) {
      throw new Error(
        `Insufficient funds: balance ${this._balance.cents} cents, requested ${amountCents} cents`,
      );
    }
    this._balance = this._balance.subtract(amount);
  }

  credit(amountCents: bigint): void {
    if (amountCents <= 0n) {
      throw new Error("Credit amount must be positive");
    }
    this._balance = this._balance.add(Money.fromCents(amountCents));
  }

  get balanceCents(): bigint {
    return this._balance.cents;
  }

  get balance(): Money {
    return this._balance;
  }
}
