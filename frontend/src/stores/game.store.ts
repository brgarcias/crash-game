import { create } from "zustand";

export type RoundPhase = "betting" | "running" | "crashed" | "waiting";

export interface LiveBet {
  betId: string;
  playerId: string;
  playerName: string;
  amountCents: string;
  status: string;
  cashOutMultiplier?: number;
  payoutCents?: string;
}

interface GameState {
  phase: RoundPhase;
  roundId: string | null;
  multiplier: number;
  bettingEndsAt: string | null;
  publicSeed: string | null;
  crashMultiplier: number | null;
  liveBets: LiveBet[];
  // My own bet tracked in the store (updated optimistically + via WS)
  myBet: LiveBet | null;
  waitingConfirmations: boolean;
  pendingConfirmations: number;
  pendingBetToastId: string | number | null;
  removeBet: (betId: string) => void;
  setPendingBetToastId: (id: string | number | null) => void;
  setPhase: (phase: RoundPhase) => void;
  setRoundId: (id: string) => void;
  setMultiplier: (m: number) => void;
  setBettingEndsAt: (t: string | null) => void;
  setPublicSeed: (s: string | null) => void;
  setCrashMultiplier: (m: number | null) => void;
  addOrUpdateBet: (bet: LiveBet) => void;
  clearBets: () => void;
  setMyBet: (bet: LiveBet | null) => void;
  updateMyBet: (updates: Partial<LiveBet>) => void;
  setWaitingConfirmations: (value: boolean) => void;
  setPendingConfirmations: (count: number) => void;
}

export const useGameStore = create<GameState>((set) => ({
  phase: "waiting",
  roundId: null,
  multiplier: 1,
  bettingEndsAt: null,
  publicSeed: null,
  crashMultiplier: null,
  liveBets: [],
  myBet: null,
  setPhase: (phase) => set({ phase }),
  setRoundId: (roundId) => set({ roundId }),
  setMultiplier: (multiplier) => set({ multiplier }),
  setBettingEndsAt: (bettingEndsAt) => set({ bettingEndsAt }),
  setPublicSeed: (publicSeed) => set({ publicSeed }),
  setCrashMultiplier: (crashMultiplier) => set({ crashMultiplier }),
  addOrUpdateBet: (bet) =>
    set((state) => {
      const existing = state.liveBets.findIndex((b) => b.betId === bet.betId);
      if (existing >= 0) {
        const next = [...state.liveBets];
        next[existing] = { ...next[existing], ...bet };
        return { liveBets: next };
      }
      return { liveBets: [...state.liveBets, bet] };
    }),
  clearBets: () => set({ liveBets: [], myBet: null }),
  setMyBet: (myBet) => set({ myBet }),
  updateMyBet: (updates) =>
    set((state) => ({
      myBet: state.myBet ? { ...state.myBet, ...updates } : null,
    })),
  waitingConfirmations: false,
  pendingConfirmations: 0,
  setWaitingConfirmations: (waitingConfirmations) =>
    set({ waitingConfirmations }),
  setPendingConfirmations: (pendingConfirmations) =>
    set({ pendingConfirmations }),
  pendingBetToastId: null,
  setPendingBetToastId: (pendingBetToastId) => set({ pendingBetToastId }),
  removeBet: (betId) =>
    set((state) => ({
      liveBets: state.liveBets.filter((b) => b.betId !== betId),
    })),
}));
