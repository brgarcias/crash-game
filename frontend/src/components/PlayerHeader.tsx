import { useAuth } from "react-oidc-context";
import { formatCents } from "@/lib/utils";

interface PlayerHeaderProps {
  balanceCents: string | undefined;
  username: string;
}

export function PlayerHeader({ balanceCents, username }: PlayerHeaderProps) {
  const auth = useAuth();

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#111",
        border: "1px solid #222",
        borderRadius: "12px",
        padding: "16px 24px",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-black tracking-tight">
          <span style={{ color: "#22c55e" }}>CRASH</span>
          <span className="text-white"> GAME</span>
        </h1>
        <span
          style={{
            padding: "2px 8px",
            background: "#22c55e22",
            color: "#22c55e",
            borderRadius: "4px",
            fontSize: "10px",
            fontFamily: "monospace",
            fontWeight: "700",
            letterSpacing: "0.1em",
          }}
        >
          PROVABLY FAIR
        </span>
      </div>

      {/* Player info */}
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-[#888] text-xs uppercase tracking-widest">Balance</div>
          <div
            style={{ color: "#22c55e", fontFamily: "monospace", fontSize: "18px", fontWeight: "700" }}
          >
            {balanceCents !== undefined ? formatCents(balanceCents) : "—"}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              background: "#22c55e22",
              border: "1px solid #22c55e44",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#22c55e",
              fontWeight: "700",
              fontSize: "14px",
            }}
          >
            {username.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-white text-sm font-medium">{username}</div>
            <button
              onClick={() => auth.signoutRedirect()}
              style={{
                background: "none",
                border: "none",
                color: "#555",
                fontSize: "11px",
                cursor: "pointer",
                padding: "0",
                textDecoration: "underline",
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
