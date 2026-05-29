import { formatCents } from "@/lib/utils";

interface BetRecord {
  betId: string;
  roundId: string;
  amountCents: string;
  status: string;
  cashOutMultiplier?: number | null;
  payoutCents?: string | null;
}

interface MyBetHistoryProps {
  bets: BetRecord[];
}

function statusStyle(status: string): React.CSSProperties {
  switch (status) {
    case "CASHED_OUT": return { color: "#22c55e" };
    case "LOST": return { color: "#ef4444" };
    case "ACTIVE": return { color: "#f59e0b" };
    default: return { color: "#666" };
  }
}

export function MyBetHistory({ bets }: MyBetHistoryProps) {
  return (
    <div style={{ background: "#111", border: "1px solid #222", borderRadius: "12px", padding: "20px" }}>
      <h3 className="font-bold text-white tracking-wide uppercase text-sm mb-4">My History</h3>

      {bets.length === 0 ? (
        <p className="text-[#444] text-sm text-center py-4">No bets yet</p>
      ) : (
        <div className="space-y-2 max-h-[280px] overflow-y-auto">
          {bets.map((bet) => (
            <div
              key={bet.betId}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "8px 12px",
                background: "#0a0a0a",
                borderRadius: "8px",
                border: "1px solid #1a1a1a",
              }}
            >
              <div>
                <div className="text-white font-mono text-sm">{formatCents(bet.amountCents)}</div>
                <div className="text-[#555] text-xs">Round {bet.roundId.slice(0, 8)}</div>
              </div>
              <div className="text-right">
                <div style={statusStyle(bet.status)} className="text-xs font-mono font-bold">
                  {bet.status === "CASHED_OUT" && bet.cashOutMultiplier
                    ? `${Number(bet.cashOutMultiplier).toFixed(2)}x`
                    : bet.status}
                </div>
                {bet.payoutCents && (
                  <div style={{ color: "#22c55e" }} className="text-xs font-mono">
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
