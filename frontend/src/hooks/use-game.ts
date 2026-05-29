import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { apiGet, apiPost } from "@/services/api";
import { useGameStore } from "@/stores/game.store";
import { toast } from "sonner";

export function useCurrentRound() {
  return useQuery<any>({
    queryKey: ["currentRound"],
    queryFn: () => apiGet<any>("/games/rounds/current"),
    refetchInterval: 2000,
    staleTime: 1000,
  });
}

export function useRoundHistory() {
  return useQuery<any>({
    queryKey: ["roundHistory"],
    queryFn: () => apiGet<any>("/games/rounds/history?limit=20"),
    staleTime: 5000,
  });
}

export function useMyBets() {
  const auth = useAuth();
  const token = auth.user?.access_token;
  return useQuery<any>({
    queryKey: ["myBets"],
    queryFn: () => apiGet<any>("/games/bets/me?limit=15", token),
    enabled: !!token,
  });
}

export function usePlaceBet() {
  const auth = useAuth();
  const qc = useQueryClient();
  const store = useGameStore();

  return useMutation<any, Error, { amountCents: number }>({
    mutationFn: (data) =>
      apiPost<any>("/games/bet", data, auth.user?.access_token),

    onSuccess: (data) => {
      // Set myBet optimistically as PENDING right after the HTTP response.
      // The bet is now saved in the DB — cash-out is NOT yet available (status=PENDING).
      // It will become ACTIVE only when bet:confirmed arrives via WebSocket
      // (after the Wallet service processes the debit via RabbitMQ).
      store.setMyBet({
        betId: data.betId,
        playerId: auth.user?.profile?.sub ?? "",
        playerName: auth.user?.profile?.preferred_username ?? "Player",
        amountCents: String(data.amountCents),
        status: "PENDING",
      });

      const toastId = toast.loading("Bet placed! Waiting for confirmation...");

      store.setPendingBetToastId(toastId);
      qc.invalidateQueries({ queryKey: ["currentRound"] });
    },

    onError: (e) => toast.error(`Bet failed: ${e.message}`),
  });
}

export function useCashOut() {
  const auth = useAuth();
  const qc = useQueryClient();
  return useMutation<any, Error>({
    mutationFn: () =>
      apiPost<any>("/games/bet/cashout", {}, auth.user?.access_token),
    onSuccess: (data) => {
      toast.success(`Cashed out at ${data.cashOutMultiplier}x! 🎉`);
      qc.invalidateQueries({ queryKey: ["currentRound"] });
      qc.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (e) => toast.error(`Cash out failed: ${e.message}`),
  });
}
