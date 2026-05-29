import { useAuth } from "react-oidc-context";

export function LoginPage() {
  const auth = useAuth();

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo / Title */}
        <div className="text-center mb-10">
          <h1 className="text-5xl font-black tracking-tight mb-2">
            <span style={{ color: "#22c55e" }}>CRASH</span>
            <span className="text-white"> GAME</span>
          </h1>
          <p className="text-[#888] text-sm tracking-widest uppercase">
            Jungle Gaming Challenge
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: "#111111",
            border: "1px solid #222222",
            borderRadius: "16px",
            padding: "40px",
          }}
        >
          <h2 className="text-xl font-bold text-white mb-2">Welcome Back</h2>
          <p className="text-[#888] text-sm mb-8">
            Sign in with your account to start playing. The multiplier waits for no one.
          </p>

          <button
            onClick={() => auth.signinRedirect()}
            style={{
              width: "100%",
              padding: "14px",
              background: "#22c55e",
              color: "#0a0a0a",
              border: "none",
              borderRadius: "8px",
              fontWeight: "700",
              fontSize: "15px",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
              transition: "opacity 0.15s",
            }}
            onMouseOver={(e) => (e.currentTarget.style.opacity = "0.85")}
            onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
          >
            Sign In with Keycloak
          </button>

          <div
            style={{
              marginTop: "24px",
              padding: "16px",
              background: "#0a0a0a",
              borderRadius: "8px",
              border: "1px solid #222",
            }}
          >
            <p className="text-[#888] text-xs text-center mb-2">Test credentials</p>
            <div className="text-center space-y-1">
              <p className="text-white text-sm font-mono">
                <span className="text-[#888]">user:</span> player
              </p>
              <p className="text-white text-sm font-mono">
                <span className="text-[#888]">pass:</span> player123
              </p>
            </div>
          </div>
        </div>

        {/* Decorative */}
        <p className="text-center text-[#444] text-xs mt-8 tracking-wider">
          Powered by Provably Fair™ Technology
        </p>
      </div>
    </div>
  );
}
