import { LiveBet } from "@/stores/game.store";
import { formatCents } from "@/lib/utils";

interface LiveBetsProps {
  bets: LiveBet[];
}

function statusColor(status: string): string {
  switch (status) {
    case "CASHED_OUT":
      return "#22c55e";
    case "ACTIVE":
      return "#f59e0b";
    case "LOST":
      return "#ef4444";
    default:
      return "#666";
  }
}

function statusLabel(bet: LiveBet): string {
  if (bet.status === "CASHED_OUT") {
    if (bet.cashOutMultiplier == null) {
      return "CASHED OUT";
    }

    return `${Number(bet.cashOutMultiplier).toFixed(2)}x`;
  }

  if (bet.status === "ACTIVE") return "ACTIVE";

  if (bet.status === "LOST") return "LOST";

  if (bet.status === "PENDING") return "PENDING...";

  return bet.status;
}

export function LiveBets({ bets }: Readonly<LiveBetsProps>) {
  const active = bets.filter((b) => b.status === "ACTIVE").length;
  const cashedOut = bets.filter((b) => b.status === "CASHED_OUT").length;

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
          Live Bets
        </h3>
        <div className="flex gap-3 text-xs font-mono">
          <span style={{ color: "#f59e0b" }}>{active} active</span>
          <span style={{ color: "#22c55e" }}>{cashedOut} out</span>
        </div>
      </div>

      {bets.length === 0 ? (
        <p className="text-[#444] text-sm text-center py-6">
          No bets yet this round
        </p>
      ) : (
        <div className="space-y-2 max-h-75 overflow-y-auto pr-1">
          {bets.map((bet) => (
            <div
              key={bet.betId}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 12px",
                background: "#0a0a0a",
                borderRadius: "8px",
                border: `1px solid ${bet.status === "CASHED_OUT" ? "#22c55e22" : "#1a1a1a"}`,
                transition: "all 0.2s",
              }}
            >
              <div className="flex items-center gap-2">
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "#1a1a1a",
                    border: "1px solid #333",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#888",
                  }}
                >
                  {bet.playerName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">
                    {bet.playerName}
                  </div>
                  <div className="text-[#555] text-xs font-mono">
                    {formatCents(bet.amountCents)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  color: statusColor(bet.status),
                  fontFamily: "monospace",
                  fontSize: "12px",
                  fontWeight: "700",
                }}
              >
                {statusLabel(bet)}
                {bet.status === "CASHED_OUT" && bet.payoutCents && (
                  <div style={{ color: "#22c55e", fontSize: "11px" }}>
                    {formatCents(bet.payoutCents)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
