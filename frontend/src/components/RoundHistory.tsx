interface RoundSummary {
  roundId: string;
  crashPoint: number;
  crashedAt?: string;
}

interface RoundHistoryProps {
  rounds: RoundSummary[];
}

function crashColor(x: number): { bg: string; text: string } {
  if (x >= 10) return { bg: "#14532d", text: "#4ade80" };
  if (x >= 3) return { bg: "#1a3a1a", text: "#22c55e" };
  if (x >= 2) return { bg: "#2a2a0a", text: "#eab308" };
  if (x >= 1.5) return { bg: "#3a1a0a", text: "#f97316" };
  return { bg: "#3a0a0a", text: "#ef4444" };
}

export function RoundHistory({ rounds }: RoundHistoryProps) {
  return (
    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
      {rounds.slice(0, 20).map((r) => {
        const { bg, text } = crashColor(r.crashPoint);
        return (
          <div
            key={r.roundId}
            title={`Round ${r.roundId.slice(0, 8)} — crashed at ${r.crashPoint.toFixed(2)}x`}
            style={{
              padding: "4px 10px",
              background: bg,
              color: text,
              borderRadius: "6px",
              fontFamily: "monospace",
              fontSize: "13px",
              fontWeight: "700",
              border: `1px solid ${text}33`,
              cursor: "default",
              whiteSpace: "nowrap",
            }}
          >
            {r.crashPoint.toFixed(2)}x
          </div>
        );
      })}
      {rounds.length === 0 && (
        <p className="text-[#444] text-xs">No rounds yet</p>
      )}
    </div>
  );
}
