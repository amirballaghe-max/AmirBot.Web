"use client";
import { useEffect, useRef, useState } from "react";
import { Gamepad2, Play, Pause, RotateCcw } from "lucide-react";

type Phase = "ready" | "running" | "paused" | "over";
type Gate = { lane: number; depth: number; bonus: boolean };
const width = 900,
  height = 480,
  horizon = 175;

export default function Orbit() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef({ toggle: () => {}, reset: () => {} });
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    let state: Phase = "ready",
      frame = 0,
      last = 0,
      steps = 0,
      points = 0,
      record = 0,
      ship = 0,
      target = 0,
      held = false,
      stick = 0;
    let gates: Gate[] = [];
    try {
      record = Number(localStorage.getItem("orbit-record")) || 0;
      setBest(record);
    } catch {}
    const stars = Array.from({ length: 85 }, () => [
      Math.random() * width,
      Math.random() * horizon,
      Math.random() * 1.7,
    ]);
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#090b26");
    sky.addColorStop(0.64, "#441961");
    sky.addColorStop(1, "#e75698");
    const phaseTo = (next: Phase) => {
      state = next;
      setPhase(next);
    };
    const gate = (depth: number): Gate => ({
      lane: Math.floor(Math.random() * 3) - 1,
      depth,
      bonus: Math.random() < 0.35,
    });
    const reset = () => {
      steps = 0;
      points = 0;
      ship = target = 0;
      setScore(0);
      phaseTo("ready");
      gates = [
        { lane: -1, depth: 0.76, bonus: false },
        { lane: 1, depth: 0.56, bonus: true },
        { lane: 0, depth: 0.36, bonus: false },
        gate(0.16),
        gate(-0.04),
      ];
    };
    const toggle = () => {
      if (state === "over") reset();
      phaseTo(state === "running" ? "paused" : "running");
    };
    controls.current = { toggle, reset };
    reset();
    function end() {
      phaseTo("over");
      if (points > record) {
        record = points;
        setBest(record);
        try {
          localStorage.setItem("orbit-record", String(record));
        } catch {}
      }
    }
    function polygon(fill: string, coords: number[], stroke?: string) {
      ctx.beginPath();
      ctx.moveTo(coords[0], coords[1]);
      for (let i = 2; i < coords.length; i += 2)
        ctx.lineTo(coords[i], coords[i + 1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    function render(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let pad: Gamepad | undefined;
      try {
        pad =
          Array.from(navigator.getGamepads?.() || []).find((p) => !!p) ??
          undefined;
      } catch {}
      if (pad?.buttons[0]?.pressed && !held) toggle();
      held = !!pad?.buttons[0]?.pressed;
      const axis = pad?.axes[0] || 0;
      const dir =
        axis < -0.45 || pad?.buttons[14]?.pressed
          ? -1
          : axis > 0.45 || pad?.buttons[15]?.pressed
            ? 1
            : 0;
      if (dir && dir !== stick) move(dir);
      stick = dir;
      if (state === "running") {
        ship += (target - ship) * Math.min(1, dt * 19);
        const delta = dt * Math.min(0.44, 0.235 + points * 0.00013);
        steps += delta;
        for (const g of gates) {
          g.depth += delta;
          if (g.depth >= 0.91) {
            const hit = Math.abs(ship - g.lane) < 0.55;
            if (hit && !g.bonus) {
              end();
              break;
            }
            points += hit ? 50 : 10;
            setScore(points);
            Object.assign(g, gate(g.depth - 1));
          }
        }
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, horizon);
      ctx.fillStyle = "#100c28";
      ctx.fillRect(0, horizon, width, height - horizon);
      ctx.fillStyle = "#ffeafd";
      for (const [x, y, r] of stars) ctx.fillRect(x, y, r, r);
      const sun = ctx.createLinearGradient(0, 34, 0, horizon);
      sun.addColorStop(0, "#fff2a1");
      sun.addColorStop(1, "#ff4a74");
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(450, 128, 88, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = "#a63277";
        ctx.fillRect(355, 107 + 10 * i, 190, 2 + i * 0.45);
      }
      for (let i = 0; i < 50; i++) {
        const x = i * 19,
          y = 165 - (0.5 + Math.cos(i * 8) * 0.45) * Math.abs(i - 24) * 4;
        ctx.fillStyle = "#241338";
        ctx.fillRect(x, y, 18, 177 - y);
        ctx.fillStyle = "#fa5881";
        ctx.fillRect(x + 4, y + 4, 3, 3);
      }
      for (let i = -8; i <= 8; i++) {
        ctx.strokeStyle = "#682470";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(450, horizon);
        ctx.lineTo(450 + i * 166, height);
        ctx.stroke();
      }
      for (let i = 0; i < 17; i++) {
        const y = horizon + (((i + steps * 15) % 17) / 17) ** 2 * 310;
        ctx.fillStyle = "#682470";
        ctx.fillRect(0, y, width, 1.5);
      }
      polygon(
        "#16172f",
        [430, horizon, 470, horizon, 858, height, 42, height],
        "#9e7bf7",
      );
      for (const side of [-1, 1]) {
        polygon("#53eeff", [
          450 + side * 20,
          horizon,
          450 + side * 416,
          height,
          450 + side * 405,
          height,
        ]);
        for (let i = 0; i < 12; i++) {
          const z = ((i + steps * 10) % 12) / 12;
          const x = 450 + side * (8 + z * z * 127),
            y = horizon + z * z * 305;
          polygon("#9999eb", [
            x,
            y,
            x + 2,
            y,
            x + side * 10 + 3,
            y + 22,
            x + side * 9,
            y + 22,
          ]);
        }
      }
      for (const g of [...gates].sort((a, b) => a.depth - b.depth)) {
        if (g.depth < 0) continue;
        const k = g.depth ** 2,
          x = 450 + g.lane * (14 + k * 259),
          y = horizon + 305 * k,
          r = 7 + k * 62;
        if (g.bonus) {
          ctx.lineWidth = Math.max(2, r * 0.18);
          ctx.strokeStyle = "#ccff5e";
          ctx.beginPath();
          ctx.arc(x, y - r * 0.55, r * 0.57, 0, Math.PI * 2);
          ctx.stroke();
          polygon("#caff76", [
            x,
            y - r,
            x + r * 0.23,
            y - r * 0.55,
            x,
            y - r * 0.1,
            x - r * 0.23,
            y - r * 0.55,
          ]);
        } else {
          polygon(
            "#d92e62",
            [x - r * 1.35, y, x - r, y - r, x + r, y - r, x + r * 1.35, y],
            "#ff7b96",
          );
          for (const offset of [-0.85, -0.22, 0.42])
            polygon("#ffe3ca", [
              x + offset * r,
              y - r * 0.9,
              x + (offset + 0.32) * r,
              y - r * 0.9,
              x + (offset + 0.04) * r,
              y - r * 0.08,
              x + (offset - 0.28) * r,
              y - r * 0.08,
            ]);
        }
      }
      const x = 450 + ship * 222;
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#48e7ff";
      polygon("#63f2ff", [x - 38, 435, x - 26, 472, x - 14, 435]);
      polygon("#63f2ff", [x + 38, 435, x + 26, 472, x + 14, 435]);
      ctx.shadowBlur = 0;
      polygon(
        "#6379e7",
        [x, 368, x + 79, 441, x + 28, 431, x, 444, x - 28, 431, x - 79, 441],
        "#dadffe",
      );
      polygon("#c5dbff", [x, 368, x + 25, 431, x, 420, x - 25, 431]);
      polygon("#0f235a", [x, 391, x + 12, 415, x, 409, x - 12, 415]);
      frame = requestAnimationFrame(render);
    }
    function move(dir: number) {
      target = Math.max(-1, Math.min(1, target + dir));
    }
    function key(e: KeyboardEvent) {
      if (e.repeat) return;
      if (["ArrowLeft", "a", "ArrowRight", "d"].includes(e.key)) {
        e.preventDefault();
        move(["ArrowLeft", "a"].includes(e.key) ? -1 : 1);
      }
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        toggle();
      }
    }
    const pointer = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      target =
        Math.floor(
          Math.max(
            0,
            Math.min(2.99, ((e.clientX - rect.left) * 3) / rect.width),
          ),
        ) - 1;
    };
    const blur = () => {
      if (state === "running") phaseTo("paused");
    };
    addEventListener("keydown", key);
    addEventListener("blur", blur);
    el.addEventListener("pointerdown", pointer);
    el.addEventListener("pointermove", pointer);
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("keydown", key);
      removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pointer);
      el.removeEventListener("pointermove", pointer);
    };
  }, []);
  const message = {
    ready: "Empezar carrera",
    running: "",
    paused: "Continuar",
    over: "Volver a jugar",
  };
  return (
    <div className="arcade">
      <div className="detailmeta">
        <Gamepad2 size={16} /> HTML5 · Carreras
      </div>
      <h2>Orbit Rush</h2>
      <div className="scoreboard">
        <span>
          Puntos <b>{score}</b>
        </span>
        <span>
          Récord <b>{best}</b>
        </span>
      </div>
      <div className="playfield">
        <canvas
          ref={canvas}
          width={width}
          height={height}
          aria-label="Pista de Orbit Rush"
        />
        {phase !== "running" && (
          <button
            className="arcadeoverlay"
            onClick={() => controls.current.toggle()}
          >
            <Play fill="currentColor" />
            {message[phase]}
          </button>
        )}
      </div>
      <div className="detailactions">
        <button className="primary" onClick={() => controls.current.toggle()}>
          {phase === "running" ? <Pause size={15} /> : <Play size={15} />}{" "}
          {phase === "running" ? "Pausar" : "Jugar"}
        </button>
        <button className="secondary" onClick={() => controls.current.reset()}>
          <RotateCcw size={15} />
          Reiniciar
        </button>
      </div>
      <p>
        Esquiva las barreras y recoge los aros. Cambia de carril con ← →, el
        ratón, el dedo o el mando.
      </p>
    </div>
  );
}
