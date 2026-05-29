import { useCreateWallet } from "@/hooks/use-wallet";
import { useQueryClient } from "@tanstack/react-query";

export function WalletSetup() {
  const create = useCreateWallet();
  const qc = useQueryClient();

  const handleCreate = () => {
    create.mutate(undefined, {
      onSuccess: () => qc.invalidateQueries({ queryKey: ["wallet"] }),
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div
        style={{
          background: "#111",
          border: "1px solid #222",
          borderRadius: "16px",
          padding: "40px",
          maxWidth: "400px",
          width: "100%",
          textAlign: "center",
        }}
      >
        <h2 className="text-2xl font-bold text-white mb-2">Set Up Your Wallet</h2>
        <p className="text-[#888] text-sm mb-2">
          You don't have a wallet yet. Create one to start playing with <strong className="text-[#22c55e]">$100.00</strong> in free play money.
        </p>

        {create.isError && (
          <p className="text-[#ef4444] text-sm mb-4">{create.error.message}</p>
        )}

        <button
          onClick={handleCreate}
          disabled={create.isPending}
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
            cursor: create.isPending ? "not-allowed" : "pointer",
            opacity: create.isPending ? 0.6 : 1,
            marginTop: "16px",
          }}
        >
          {create.isPending ? "Creating…" : "Create Wallet & Play"}
        </button>
      </div>
    </div>
  );
}
