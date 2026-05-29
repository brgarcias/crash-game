import { useAuth } from "react-oidc-context";
import { LoginPage } from "./pages/LoginPage";
import { GamePage } from "./pages/GamePage";

export default function App() {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#22c55e] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#888] text-sm tracking-widest uppercase">Loading…</p>
        </div>
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return <LoginPage />;
  }

  return <GamePage />;
}
