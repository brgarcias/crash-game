/**
 * Money — immutable value object representing a monetary amount in cents (BIGINT).
 * Never uses floating-point arithmetic.
 */
export class Money {
  private readonly _cents: bigint;

  private constructor(cents: bigint) {
    if (cents < 0n) {
      throw new Error("Money cannot be negative");
    }
    this._cents = cents;
  }

  static fromCents(cents: bigint): Money {
    return new Money(cents);
  }

  static zero(): Money {
    return new Money(0n);
  }

  add(other: Money): Money {
    return new Money(this._cents + other._cents);
  }

  subtract(other: Money): Money {
    if (other._cents > this._cents) {
      throw new Error("Insufficient funds");
    }
    return new Money(this._cents - other._cents);
  }

  isGreaterThanOrEqual(other: Money): boolean {
    return this._cents >= other._cents;
  }

  isZero(): boolean {
    return this._cents === 0n;
  }

  equals(other: Money): boolean {
    return this._cents === other._cents;
  }

  get cents(): bigint {
    return this._cents;
  }

  toString(): string {
    return `$${(Number(this._cents) / 100).toFixed(2)}`;
  }
}
