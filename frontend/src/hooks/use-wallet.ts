import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { apiGet, apiPost } from "@/services/api";

export interface WalletData {
  walletId: string;
  playerId: string;
  balanceCents: string;
}

export function useWallet() {
  const auth = useAuth();
  const token = auth.user?.access_token;

  return useQuery<WalletData>({
    queryKey: ["wallet"],
    queryFn: () => apiGet<WalletData>("/wallets/me", token),
    enabled: !!token,
    retry: false,
  });
}

export function useCreateWallet() {
  const auth = useAuth();
  const token = auth.user?.access_token;
  return useMutation<WalletData, Error>({
    mutationFn: () => apiPost<WalletData>("/wallets", {}, token),
  });
}
