import { useAuth } from "react-oidc-context";
import { useWallet } from "@/hooks/use-wallet";
import { useCurrentRound, useRoundHistory, useMyBets } from "@/hooks/use-game";
import { useGameSocket } from "@/hooks/use-game-socket";
import { useGameStore } from "@/stores/game.store";
import { WalletSetup } from "@/components/WalletSetup";
import { PlayerHeader } from "@/components/PlayerHeader";
import { CrashGraph } from "@/components/CrashGraph";
import { BetControls } from "@/components/BetControls";
import { LiveBets } from "@/components/LiveBets";
import { RoundHistory } from "@/components/RoundHistory";
import { MyBetHistory } from "@/components/MyBetHistory";

export function GamePage() {
  const auth = useAuth();
  const username = auth.user?.profile?.preferred_username ?? "Player";
  const playerId = auth.user?.profile?.sub ?? "";

  // Init WebSocket
  useGameSocket();

  // Data fetching
  const {
    data: wallet,
    isLoading: walletLoading,
    isError: walletError,
  } = useWallet();
  const { data: currentRound } = useCurrentRound();
  const { data: historyData } = useRoundHistory();
  const { data: myBetsData } = useMyBets();

  // Game state from socket store
  const {
    phase,
    multiplier,
    bettingEndsAt,
    crashMultiplier,
    liveBets,
    myBet,
    waitingConfirmations,
    pendingConfirmations,
  } = useGameStore();

  // Loading wallet
  if (walletLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#22c55e] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // No wallet yet → prompt creation
  if (walletError || !wallet) {
    return <WalletSetup />;
  }

  // ── myBet resolution ────────────────────────────────────────────────────────
  // Priority: store (WS-driven, real-time) > REST fallback (for reconnect recovery)
  const currentBets = currentRound?.bets ?? [];
  const myBetFromApi = currentBets.find((b: any) => b.playerId === playerId);

  // Use store's myBet if available (it's the most up-to-date source).
  // Fall back to REST API bet only on first load / after reconnect when store is empty.
  const resolvedMyBet =
    myBet ??
    (myBetFromApi
      ? {
          betId: myBetFromApi.betId ?? myBetFromApi.id,
          playerId: myBetFromApi.playerId,
          playerName: myBetFromApi.playerName,
          amountCents: String(myBetFromApi.amountCents),
          status: myBetFromApi.status,
          cashOutMultiplier: myBetFromApi.cashOutMultiplier,
          payoutCents: myBetFromApi.payoutCents,
        }
      : undefined);

  // ── Live bets list ───────────────────────────────────────────────────────────
  // Merge WS bets with REST bets so reconnecting players still see the list.
  // WS store is the source of truth; REST fills in any bets not yet received via WS.
  const wsIds = new Set(liveBets.map((b) => b.betId));

  const apiBetsNotInWs = currentBets.filter((b: any) => {
    const id = b.betId ?? b.id;

    const isLive = b.status === "PENDING" || b.status === "ACTIVE";

    return isLive && !wsIds.has(id);
  });

  const allLiveBets = [
    ...liveBets.filter((b) =>
      ["PENDING", "ACTIVE", "CASHED_OUT"].includes(b.status),
    ),
    ...apiBetsNotInWs,
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a0a",
        color: "#f0f0f0",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        padding: "20px",
        maxWidth: "1400px",
        margin: "0 auto",
      }}
    >
      {/* Header */}
      <PlayerHeader balanceCents={wallet.balanceCents} username={username} />

      {/* Round history bar */}
      <div
        style={{
          background: "#111",
          border: "1px solid #222",
          borderRadius: "10px",
          padding: "12px 16px",
        }}
      >
        <div className="flex items-center gap-3">
          <span className="text-[#555] text-xs uppercase tracking-widest font-bold whitespace-nowrap">
            History
          </span>
          <RoundHistory rounds={historyData?.rounds ?? []} />
        </div>
      </div>

      {/* Main layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 380px",
          gap: "20px",
          flex: 1,
        }}
      >
        {/* Left column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Graph */}
          <div style={{ height: "420px", position: "relative" }}>
            {/* Public seed badge */}
            {currentRound?.publicSeed && (
              <div
                style={{
                  position: "absolute",
                  top: "12px",
                  left: "12px",
                  zIndex: 10,
                  background: "#0a0a0a99",
                  backdropFilter: "blur(4px)",
                  border: "1px solid #333",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontFamily: "monospace",
                  fontSize: "10px",
                  color: "#555",
                }}
              >
                seed: {currentRound.publicSeed.slice(0, 16)}…
              </div>
            )}
            <CrashGraph
              multiplier={multiplier}
              phase={phase}
              crashMultiplier={crashMultiplier}
            />
          </div>

          {/* Bet controls — receives the store-driven myBet */}
          <BetControls
            phase={phase}
            multiplier={multiplier}
            balanceCents={wallet.balanceCents}
            bettingEndsAt={bettingEndsAt}
            myBet={resolvedMyBet}
            waitingConfirmations={waitingConfirmations}
            pendingConfirmations={pendingConfirmations}
          />
        </div>

        {/* Right column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <LiveBets bets={allLiveBets} />
          <MyBetHistory bets={myBetsData?.bets ?? []} />
        </div>
      </div>
    </div>
  );
}
