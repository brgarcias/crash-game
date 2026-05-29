import { useState, useEffect } from "react";
import { RoundPhase, LiveBet } from "@/stores/game.store";
import { usePlaceBet, useCashOut } from "@/hooks/use-game";
import { formatCents, formatMultiplier } from "@/lib/utils";

interface BetControlsProps {
  phase: RoundPhase;
  multiplier: number;
  balanceCents: string | undefined;
  bettingEndsAt: string | null;
  myBet?: LiveBet;
  waitingConfirmations: boolean;
  pendingConfirmations: number;
}

export function BetControls({
  phase,
  multiplier,
  balanceCents,
  bettingEndsAt,
  myBet,
  waitingConfirmations,
  pendingConfirmations,
}: Readonly<BetControlsProps>) {
  const [amountInput, setAmountInput] = useState("10.00");
  const [countdown, setCountdown] = useState(0);
  const placeBet = usePlaceBet();
  const cashOut = useCashOut();

  useEffect(() => {
    // only runs countdown during betting phase
    if (phase !== "betting" || !bettingEndsAt) return;

    // pause countdown while bet is being confirmed
    if (myBet?.status === "PENDING") return;

    const updateCountdown = () => {
      const ms = new Date(bettingEndsAt).getTime() - Date.now();
      setCountdown(Math.max(0, ms / 1000));
    };

    // immediate sync
    updateCountdown();

    const interval = setInterval(updateCountdown, 50);

    return () => clearInterval(interval);
  }, [phase, bettingEndsAt, myBet?.status]);

  const amountCents = Math.round(Number.parseFloat(amountInput || "0") * 100);
  const potentialPayout = myBet
    ? Math.floor(Number.parseFloat(myBet.amountCents) * multiplier)
    : 0;

  // Can place a new bet: only during betting phase, no existing bet, valid amount
  const canBet =
    phase === "betting" &&
    !myBet &&
    amountCents >= 100 &&
    amountCents <= 100000;

  // Can cash out: round is running AND my bet is confirmed ACTIVE
  // PENDING = wallet debit in progress → not yet cashable
  // ACTIVE  = wallet debited, bet confirmed → cash out available
  const canCashOut = phase === "running" && myBet?.status === "ACTIVE";

  const quickAmounts = [100, 500, 1000, 5000]; // cents

  // ── Button state helpers ──────────────────────────────────────────────────
  function getBetButtonLabel(): string {
    if (placeBet.isPending) return "Placing bet…";
    if (phase === "running") {
      if (myBet?.status === "PENDING") return "Confirming bet…";
      if (myBet?.status === "ACTIVE") return "Bet active";
      return "Round in progress";
    }
    if (phase === "crashed") return "Round ended";
    if (myBet?.status === "PENDING") return "Confirming bet…";
    if (myBet?.status === "ACTIVE") return "Bet confirmed ✓";
    return "PLACE BET";
  }

  return (
    <div
      style={{
        background: "#111",
        border: "1px solid #222",
        borderRadius: "12px",
        padding: "20px",
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-white tracking-wide uppercase text-sm">
          Bet Controls
        </h3>
        {balanceCents && (
          <span className="text-[#22c55e] font-mono text-sm font-bold">
            {formatCents(balanceCents)}
          </span>
        )}
      </div>

      {/* Countdown */}
      {phase === "betting" && waitingConfirmations ? (
        <div
          style={{
            background: "#0a0a0a",
            border: "1px solid #f59e0b44",
            borderRadius: "8px",
            padding: "10px 16px",
          }}
          className="flex items-center gap-2 mb-4"
        >
          <div className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse" />

          <span className="text-[#f59e0b] text-xs uppercase tracking-widest">
            Waiting confirmations ({pendingConfirmations})
          </span>
        </div>
      ) : (
        <div
          style={{
            background: "#0a0a0a",
            border: "1px solid #333",
            borderRadius: "8px",
            padding: "10px 16px",
          }}
          className="flex items-center gap-2 mb-4"
        >
          <div className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
          <span className="text-[#888] text-xs uppercase tracking-widest">
            Betting closes in
          </span>
          <span className="text-white font-mono font-bold ml-auto">
            {countdown.toFixed(1)}s
          </span>
        </div>
      )}

      {/* PENDING confirmation indicator */}
      {myBet?.status === "PENDING" && (
        <div
          style={{
            background: "#0a0a0a",
            border: "1px solid #f59e0b44",
            borderRadius: "8px",
            padding: "10px 16px",
          }}
          className="flex items-center gap-2 mb-4"
        >
          <div className="w-2 h-2 rounded-full bg-[#f59e0b] animate-pulse" />
          <span className="text-[#f59e0b] text-xs uppercase tracking-widest">
            Confirming payment…
          </span>
        </div>
      )}

      {/* Amount input */}
      <div className="mb-3">
        <label className="text-[#888] text-xs uppercase tracking-widest mb-2 block">
          Amount ($)
        </label>
        <input
          type="number"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          min="1"
          max="1000"
          step="0.01"
          disabled={phase !== "betting" || !!myBet}
          style={{
            width: "100%",
            padding: "10px 14px",
            background: "#0a0a0a",
            border: "1px solid #333",
            borderRadius: "8px",
            color: "#fff",
            fontFamily: "monospace",
            fontSize: "16px",
          }}
        />
      </div>

      {/* Quick amounts */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {quickAmounts.map((c) => (
          <button
            key={c}
            onClick={() => setAmountInput((c / 100).toFixed(2))}
            disabled={phase !== "betting" || !!myBet}
            style={{
              padding: "6px",
              background: "#0a0a0a",
              border: "1px solid #333",
              borderRadius: "6px",
              color: "#888",
              fontSize: "12px",
              cursor: "pointer",
              fontFamily: "monospace",
            }}
          >
            {formatCents(c)}
          </button>
        ))}
      </div>

      {/* Active bet info */}
      {myBet && (
        <div
          style={{
            background: "#0a0a0a",
            border: `1px solid ${myBet.status === "ACTIVE" ? "#22c55e33" : "#f59e0b33"}`,
            borderRadius: "8px",
            padding: "10px 14px",
            marginBottom: "12px",
          }}
        >
          <div className="flex justify-between text-sm">
            <span className="text-[#888]">Your bet:</span>
            <span className="text-white font-mono">
              {formatCents(myBet.amountCents)}
            </span>
          </div>
          {phase === "running" && myBet.status === "ACTIVE" && (
            <div className="flex justify-between text-sm mt-1">
              <span className="text-[#888]">Potential payout:</span>
              <span className="text-[#22c55e] font-mono font-bold">
                {formatCents(potentialPayout)}
              </span>
            </div>
          )}
          {myBet.status === "PENDING" && (
            <div className="flex justify-between text-sm mt-1">
              <span className="text-[#f59e0b] text-xs">
                Waiting for payment confirmation
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action button */}
      {canCashOut ? (
        <button
          onClick={() => cashOut.mutate()}
          disabled={cashOut.isPending}
          style={{
            width: "100%",
            padding: "14px",
            background: "#22c55e",
            color: "#0a0a0a",
            border: "none",
            borderRadius: "8px",
            fontWeight: "800",
            fontSize: "14px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
            transition: "opacity 0.15s",
            opacity: cashOut.isPending ? 0.6 : 1,
          }}
        >
          {cashOut.isPending
            ? "Cashing out…"
            : `CASH OUT — ${formatMultiplier(multiplier)}`}
        </button>
      ) : (
        <button
          onClick={() => placeBet.mutate({ amountCents })}
          disabled={!canBet || placeBet.isPending}
          style={{
            width: "100%",
            padding: "14px",
            background: canBet ? "#22c55e" : "#1a1a1a",
            color: canBet ? "#0a0a0a" : "#444",
            border: `1px solid ${canBet ? "#22c55e" : "#333"}`,
            borderRadius: "8px",
            fontWeight: "800",
            fontSize: "14px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: canBet ? "pointer" : "not-allowed",
            transition: "all 0.15s",
          }}
        >
          {getBetButtonLabel()}
        </button>
      )}
    </div>
  );
}
