import { createHmac, randomBytes } from "node:crypto";

/**
 * Provably Fair algorithm for crash game.
 *
 * Algorithm:
 * 1. Generate a serverSeed (random, kept secret until after round ends)
 * 2. Generate a publicSeed (visible before round starts)
 * 3. Compute HMAC-SHA256(serverSeed, publicSeed) -> hex hash
 * 4. Convert first 8 hex chars to integer E
 * 5. Apply house edge formula: floor(101 / (1 - E/2^32)) / 100
 *    Min crash point: 1.00x
 *
 * Players can verify: given serverSeed (revealed post-round) + publicSeed,
 * reproduce the same HMAC and crash point independently.
 */

const HOUSE_EDGE_PERCENT = 1; // 1%

export class ProvablyFair {
  static generateServerSeed(): string {
    return randomBytes(32).toString("hex");
  }

  static generatePublicSeed(): string {
    return randomBytes(16).toString("hex");
  }

  static computeCrashPoint(serverSeed: string, publicSeed: string): number {
    const hmac = createHmac("sha256", serverSeed);
    hmac.update(publicSeed);
    const hash = hmac.digest("hex");

    // Take first 8 hex chars => 32-bit integer
    const E = parseInt(hash.slice(0, 8), 16);

    // House edge: if E % 100 === 0, house wins => crash at 1.00x
    if (E % 100 === 0) return 1.0;

    // Formula: floor(101 / (1 - E / 2^32)) / 100
    const divisor = 1 - E / 2 ** 32;
    const raw = Math.floor((100 - HOUSE_EDGE_PERCENT) / divisor) / 100;

    return Math.max(1.0, Math.round(raw * 100) / 100);
  }

  static verifyRound(
    serverSeed: string,
    publicSeed: string,
    claimedCrashPoint: number,
  ): boolean {
    const computed = ProvablyFair.computeCrashPoint(serverSeed, publicSeed);
    return Math.abs(computed - claimedCrashPoint) < 0.001;
  }

  static computeHashChain(serverSeed: string): string {
    const hmac = createHmac("sha256", serverSeed);
    hmac.update("chain");
    return hmac.digest("hex");
  }
}
