import { useEffect, useRef } from "react";
import { RoundPhase } from "@/stores/game.store";

interface CrashGraphProps {
  multiplier: number;
  phase: RoundPhase;
  crashMultiplier: number | null;
}

export function CrashGraph({
  multiplier,
  phase,
  crashMultiplier,
}: Readonly<CrashGraphProps>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>([]);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (phase === "betting" || phase === "waiting") {
      historyRef.current = [];
    }
  }, [phase]);

  useEffect(() => {
    if (phase === "running") {
      historyRef.current.push(multiplier);
      if (historyRef.current.length > 600) historyRef.current.shift();
    }
    if (phase === "crashed" && crashMultiplier !== null) {
      historyRef.current.push(crashMultiplier);
    }
  }, [multiplier, phase, crashMultiplier]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    const draw = () => {
      const W = (canvas.width = canvas.offsetWidth);
      const H = (canvas.height = canvas.offsetHeight);
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = "#0f0f0f";
      ctx.fillRect(0, 0, W, H);

      // Grid
      ctx.strokeStyle = "#1a1a1a";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const y = (H * i) / 5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let i = 0; i <= 8; i++) {
        const x = (W * i) / 8;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      const isCrashed = phase === "crashed";
      const isBetting = phase === "betting" || phase === "waiting";

      if (isBetting) {
        // Waiting state
        ctx.fillStyle = "#333";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.fillText("WAITING FOR NEXT ROUND...", W / 2, H / 2);
        frameRef.current = requestAnimationFrame(draw);
        return;
      }

      const history = historyRef.current;
      if (history.length < 2) {
        frameRef.current = requestAnimationFrame(draw);
        return;
      }

      const maxMult = Math.max(...history, 1.5);
      const pad = { l: 60, r: 20, t: 20, b: 40 };
      const gW = W - pad.l - pad.r;
      const gH = H - pad.t - pad.b;

      const toX = (i: number) => pad.l + (i / (history.length - 1)) * gW;
      const toY = (v: number) => pad.t + gH - ((v - 1) / (maxMult - 1)) * gH;

      // Draw curve
      const color = isCrashed ? "#ef4444" : "#22c55e";
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(history[0]));
      for (let i = 1; i < history.length; i++) {
        ctx.lineTo(toX(i), toY(history[i]));
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Fill under curve
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(history[0]));
      for (let i = 1; i < history.length; i++) {
        ctx.lineTo(toX(i), toY(history[i]));
      }
      ctx.lineTo(toX(history.length - 1), H - pad.b);
      ctx.lineTo(toX(0), H - pad.b);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(
        0,
        isCrashed ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)",
      );
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fill();

      // Y-axis labels
      ctx.fillStyle = "#555";
      ctx.font = "11px monospace";
      ctx.textAlign = "right";
      for (let i = 1; i <= 4; i++) {
        const v = 1 + ((maxMult - 1) * i) / 4;
        ctx.fillText(`${v.toFixed(1)}x`, pad.l - 6, toY(v) + 4);
      }

      // Current multiplier display
      const displayMult = isCrashed ? crashMultiplier! : multiplier;
      const displayColor = isCrashed ? "#ef4444" : "#22c55e";
      ctx.fillStyle = displayColor;
      ctx.font = `bold ${isCrashed ? 52 : 60}px monospace`;
      ctx.textAlign = "center";
      ctx.shadowBlur = 20;
      ctx.shadowColor = displayColor;
      ctx.fillText(`${displayMult.toFixed(2)}x`, W / 2, H / 2 + 20);
      ctx.shadowBlur = 0;

      if (isCrashed) {
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 18px monospace";
        ctx.fillText("CRASHED!", W / 2, H / 2 - 30);
      }

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameRef.current);
  }, [phase, multiplier, crashMultiplier]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "12px",
        border: "1px solid #222",
      }}
    />
  );
}
