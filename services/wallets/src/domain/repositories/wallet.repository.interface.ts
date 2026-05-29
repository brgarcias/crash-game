import { Wallet } from "../wallet/wallet.aggregate";

export interface IWalletRepository {
  save(wallet: Wallet): Promise<void>;
  findByPlayerId(playerId: string): Promise<Wallet | null>;
  findById(id: string): Promise<Wallet | null>;
}

export const WALLET_REPOSITORY = Symbol("WALLET_REPOSITORY");
