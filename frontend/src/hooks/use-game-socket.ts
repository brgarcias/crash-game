import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useGameStore } from "@/stores/game.store";
import { useAuth } from "react-oidc-context";
import { toast } from "sonner";

const WS_URL = import.meta.env.VITE_WS_URL ?? "http://localhost:8000";

export function useGameSocket() {
  const socketRef = useRef<Socket | null>(null);
  const qc = useQueryClient();
  const store = useGameStore();
  const auth = useAuth();
  const playerId = auth.user?.profile?.sub ?? "";

  useEffect(() => {
    const socket = io(WS_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[WS] connected");
    });

    // ─── BETTING PHASE ────────────────────────────────────────────────────────
    // New round started: reset everything, allow bets
    socket.on(
      "round:betting",
      (payload: {
        roundId: string;
        publicSeed: string;
        bettingEndsAt: string;
      }) => {
        store.setPhase("betting");
        store.setRoundId(payload.roundId);
        store.setPublicSeed(payload.publicSeed);
        store.setBettingEndsAt(payload.bettingEndsAt);
        store.setMultiplier(1);
        store.setCrashMultiplier(null);
        store.clearBets(); // clears liveBets AND myBet
        qc.invalidateQueries({ queryKey: ["currentRound"] });
      },
    );

    // ─── ROUND STARTED ────────────────────────────────────────────────────────
    // Game begins: multiplier starts ticking. We switch to "running" here —
    // myBet status (PENDING → ACTIVE) is handled by bet:confirmed below.
    socket.on("round:started", (_payload: { roundId: string }) => {
      store.setPhase("running");
      store.setBettingEndsAt(null);
      store.setWaitingConfirmations(false);
      store.setPendingConfirmations(0);
      qc.invalidateQueries({ queryKey: ["currentRound"] });
    });

    socket.on("round:tick", (payload: { multiplier: number }) => {
      store.setMultiplier(payload.multiplier);
    });

    // ─── ROUND CRASHED ────────────────────────────────────────────────────────
    socket.on(
      "round:crashed",
      (payload: {
        roundId: string;
        crashMultiplier: number;
        publicSeed: string;
      }) => {
        store.setPhase("crashed");
        store.setCrashMultiplier(payload.crashMultiplier);
        store.setMultiplier(payload.crashMultiplier);
        // If my bet was still ACTIVE (didn't cash out), mark it as LOST
        store.updateMyBet({ status: "LOST" });
        qc.invalidateQueries({ queryKey: ["currentRound"] });
        qc.invalidateQueries({ queryKey: ["roundHistory"] });
        qc.invalidateQueries({ queryKey: ["myBets"] });
        qc.invalidateQueries({ queryKey: ["wallet"] });
      },
    );

    // ─── BET CONFIRMED ────────────────────────────────────────────────────────
    // Wallet debit succeeded → bet is now ACTIVE. This is the authoritative
    // signal: only after this event should cash-out be available for the player.
    socket.on("bet:confirmed", (payload: any) => {
      const state = useGameStore.getState();

      state.addOrUpdateBet(payload);

      if (payload.playerId === playerId) {
        if (state.myBet?.status !== "ACTIVE") {
          state.updateMyBet({
            status: payload.status ?? "ACTIVE",
          });

          if (state.pendingBetToastId) {
            toast.dismiss(state.pendingBetToastId);

            state.setPendingBetToastId(null);
          }

          toast.success("Bet confirmed ✓", {
            description: "Cash out is now available",
          });
        }
      }

      qc.invalidateQueries({ queryKey: ["currentRound"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    });

    // ─── CASH OUT ─────────────────────────────────────────────────────────────
    socket.on("bet:cashout", (payload: any) => {
      const state = useGameStore.getState();

      state.addOrUpdateBet({
        ...payload,
        status: "CASHED_OUT",
      });

      if (payload.playerId === playerId) {
        state.updateMyBet({
          status: "CASHED_OUT",
          cashOutMultiplier: payload.cashOutMultiplier,
          payoutCents: payload.payoutCents,
        });

        toast.success(`Cashed out at ${payload.cashOutMultiplier}x! 🚀`);
      }

      qc.setQueryData(["myBets"], (old: any) => {
        if (!old?.bets) {
          return old;
        }

        return {
          ...old,
          bets: old.bets.map((bet: any) =>
            bet.betId === payload.betId || bet.id === payload.betId
              ? {
                  ...bet,
                  status: "CASHED_OUT",
                  cashOutMultiplier: payload.cashOutMultiplier,
                  payoutCents: payload.payoutCents,
                }
              : bet,
          ),
        };
      });

      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["myBets"] });
    });

    socket.on("bet:failed", (payload: any) => {
      const state = useGameStore.getState();

      if (payload.playerId !== playerId) {
        return;
      }

      if (state.pendingBetToastId) {
        toast.dismiss(state.pendingBetToastId);

        state.setPendingBetToastId(null);
      }

      state.setMyBet(null);

      toast.error("Bet confirmation failed");
    });

    // ─── WAITING CONFIRMATIONS ────────────────────────────────────────────────
    socket.on(
      "round:waiting-confirmations",
      (payload: { roundId: string; pendingBets: number }) => {
        store.setWaitingConfirmations(true);
        store.setPendingConfirmations(payload.pendingBets);
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [playerId]);

  return socketRef;
}
