"use client";
import { useEffect, useRef, useState } from "react";
import { Gamepad2, Play, Pause, RotateCcw } from "lucide-react";
type Phase = "ready" | "play" | "pause" | "win" | "lose";
export default function Arcade() {
  const canvas = useRef<HTMLCanvasElement>(null),
    phase = useRef<Phase>("ready"),
    command = useRef<() => void>(() => {}),
    reset = useRef<() => void>(() => {});
  const [state, setState] = useState<Phase>("ready"),
    [score, setScore] = useState(0),
    [lives, setLives] = useState(3);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    const w = 720,
      h = 420;
    let paddle = 360,
      x = 360,
      y = 335,
      vx = 175,
      vy = -220,
      life = 3,
      points = 0,
      frame = 0,
      last = 0,
      held = false;
    const keys = new Set<string>();
    let bricks: boolean[] = [];
    const set = (p: Phase) => {
      phase.current = p;
      setState(p);
    };
    const serve = () => {
      x = paddle;
      y = h - 40;
      vx = (Math.random() > 0.5 ? 1 : -1) * 145;
      vy = -230;
    };
    const restart = () => {
      bricks = Array(40).fill(true);
      paddle = 360;
      life = 3;
      points = 0;
      setLives(life);
      setScore(0);
      serve();
      set("ready");
    };
    const action = () => {
      if (["win", "lose"].includes(phase.current)) restart();
      set(phase.current === "play" ? "pause" : "play");
    };
    reset.current = restart;
    command.current = action;
    restart();
    function draw(now: number) {
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      let pad: Gamepad | null = null;
      try {
        pad = Array.from(navigator.getGamepads?.() || []).find(Boolean) || null;
      } catch {}
      if (pad?.buttons[0]?.pressed && !held) action();
      held = !!pad?.buttons[0]?.pressed;
      const axis = pad?.axes[0] || 0;
      const direction =
        Number(
          keys.has("ArrowRight") || keys.has("d") || !!pad?.buttons[15]?.pressed,
        ) -
        Number(
          keys.has("ArrowLeft") || keys.has("a") || !!pad?.buttons[14]?.pressed,
        ) +
        (Math.abs(axis) > 0.15 ? axis : 0);
      if (phase.current === "play" || phase.current === "ready")
        paddle = Math.max(
          56,
          Math.min(
            w - 56,
            paddle + Math.max(-1, Math.min(1, direction)) * 470 * dt,
          ),
        );
      if (phase.current === "ready") x = paddle;
      if (phase.current === "play") {
        const prevY = y;
        x += vx * dt;
        y += vy * dt;
        if (x < 8 || x > w - 8) {
          vx = x < 8 ? Math.abs(vx) : -Math.abs(vx);
          x = Math.max(8, Math.min(w - 8, x));
        }
        if (y < 8) {
          vy = Math.abs(vy);
          y = 8;
        }
        if (
          vy > 0 &&
          prevY <= h - 26 &&
          y + 7 >= h - 26 &&
          Math.abs(x - paddle) < 62
        ) {
          y = h - 34;
          const angle = ((x - paddle) / 62) * 1.05;
          const speed = Math.min(440, Math.hypot(vx, vy) + 8);
          vx = Math.sin(angle) * speed;
          vy = -Math.cos(angle) * speed;
        }
        for (let i = 0; i < bricks.length; i++) {
          if (!bricks[i]) continue;
          const bx = 22 + (i % 8) * 85,
            by = 42 + Math.floor(i / 8) * 30;
          if (
            x + 7 >= bx &&
            x - 7 <= bx + 78 &&
            y + 7 >= by &&
            y - 7 <= by + 18
          ) {
            bricks[i] = false;
            if (prevY <= by || prevY >= by + 18) vy *= -1;
            else vx *= -1;
            setScore(++points * 10);
            if (points === 40) set("win");
            break;
          }
        }
        if (y > h + 8) {
          setLives(--life);
          if (life === 0) set("lose");
          else {
            serve();
            set("ready");
          }
        }
      }
      ctx.fillStyle = "#07131f";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#102737";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < w; i += 30) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
      }
      for (let i = 0; i < h; i += 30) {
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
      }
      ctx.stroke();
      bricks.forEach((on, i) => {
        if (!on) return;
        const bx = 22 + (i % 8) * 85,
          by = 42 + Math.floor(i / 8) * 30;
        ctx.fillStyle = ["#acff36", "#59e9be", "#27bee3", "#8583fa", "#bb65e7"][
          Math.floor(i / 8)
        ];
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 7;
        ctx.fillRect(bx, by, 78, 18);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff66";
        ctx.fillRect(bx, by, 78, 3);
      });
      ctx.fillStyle = "#bdff54";
      ctx.shadowColor = "#8aff38";
      ctx.shadowBlur = 16;
      ctx.fillRect(paddle - 55, h - 26, 110, 9);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      frame = requestAnimationFrame(draw);
    }
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement && e.key === " ") return;
      if (["ArrowLeft", "ArrowRight", "a", "d", " "].includes(e.key)) {
        e.preventDefault();
        if (e.type === "keyup") keys.delete(e.key);
        else {
          keys.add(e.key);
          if (e.key === " " && !e.repeat) action();
        }
      }
    };
    const pointer = (e: PointerEvent) => {
      if (phase.current === "pause") return;
      const r = el.getBoundingClientRect();
      paddle = Math.max(
        56,
        Math.min(w - 56, ((e.clientX - r.left) * w) / r.width),
      );
    };
    const blur = () => {
      keys.clear();
      if (phase.current === "play") set("pause");
    };
    el.addEventListener("pointermove", pointer);
    el.addEventListener("pointerdown", pointer);
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    addEventListener("blur", blur);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", pointer);
      el.removeEventListener("pointerdown", pointer);
      removeEventListener("keydown", key);
      removeEventListener("keyup", key);
      removeEventListener("blur", blur);
    };
  }, []);
  const messages = {
    ready: "Lanza la bola",
    play: "",
    pause: "En pausa",
    win: "¡Nivel completado!",
    lose: "Fin de la partida",
  };
  return (
    <div className="arcade">
      <div className="detailmeta">
        <Gamepad2 size={16} /> HTML5 · Arcade
      </div>
      <h2>Neon Breaker</h2>
      <div className="scoreboard">
        <span>
          Puntos <b>{score}</b>
        </span>
        <span>
          Vidas <b>{lives}</b>
        </span>
      </div>
      <div className="playfield">
        <canvas
          ref={canvas}
          width="720"
          height="420"
          aria-label="Campo de juego de Neon Breaker"
        />
        {state !== "play" && (
          <button className="arcadeoverlay" onClick={() => command.current()}>
            <Play fill="currentColor" />
            {messages[state]}
          </button>
        )}
      </div>
      <div className="detailactions">
        <button className="primary" onClick={() => command.current()}>
          {state === "play" ? <Pause size={15} /> : <Play size={15} />}{" "}
          {state === "play"
            ? "Pausar"
            : state === "pause"
              ? "Continuar"
              : "Jugar"}
        </button>
        <button className="secondary" onClick={() => reset.current()}>
          <RotateCcw size={15} />
          Reiniciar
        </button>
      </div>
      <p>
        Mueve la pala con ← →, el ratón, el dedo o el joystick. Usa espacio o el
        botón A para jugar y pausar.
      </p>
    </div>
  );
}
