"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

type Phase = "ready" | "running" | "paused" | "over";
type Obstacle = {
  lane: number;
  z: number;
  type: "gate" | "wall" | "coin" | "bar";
  passed?: boolean;
};
const directions = ["Izquierda", "Saltar", "Agacharse", "Derecha"];
const width = 900,
  height = 500;
export default function Skyline() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [meters, setMeters] = useState(0),
    [coins, setCoins] = useState(0),
    [best, setBest] = useState(0);
  const control = useRef({
    toggle: () => {},
    reset: () => {},
    move: (_n: number) => {},
  });
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    let state: Phase = "ready",
      last = 0,
      frame = 0,
      distance = 0,
      record = 0,
      cash = 0,
      lane = 0,
      x = 0,
      jump = 0,
      duck = 0,
      nextRow = 0;
    let obstacles: Obstacle[] = [];
    let previousKeys: boolean[] = [];
    try {
      record = Number(localStorage.getItem("skyline-best")) || 0;
      setBest(record);
    } catch {}
    const change = (p: Phase) => {
      state = p;
      setPhase(p);
    };
    function reset() {
      lane = x = distance = cash = jump = duck = 0;
      setMeters(0);
      setCoins(0);
      obstacles = [
        { lane: 0, z: 0.55, type: "coin" },
        { lane: 0, z: 0.38, type: "coin" },
        { lane: 0, z: 0.18, type: "bar" },
        { lane: 1, z: 0.18, type: "wall" },
      ];
      nextRow = 0.22;
      change("ready");
    }
    function toggle() {
      if (state === "over") reset();
      change(state === "running" ? "paused" : "running");
    }
    function move(n: number) {
      if (state !== "running") return;
      if (n === 0 || n === 3)
        lane = Math.min(1, Math.max(-1, lane + (n === 0 ? -1 : 1)));
      if (n === 1 && jump === 0) {
        jump = 0.76;
        duck = 0;
      }
      if (n === 2) {
        duck = 0.64;
        jump = 0;
      }
    }
    control.current = { toggle, reset, move };
    reset();
    function collide() {
      change("over");
      if (distance > record) {
        record = Math.floor(distance);
        setBest(record);
        try {
          localStorage.setItem("skyline-best", String(record));
        } catch {}
      }
    }
    function advance(dt: number) {
      const speed = Math.min(0.52, 0.285 + distance / 5500);
      distance += dt * speed * 62;
      setMeters(Math.floor(distance));
      x += (lane - x) * Math.min(1, dt * 17);
      jump = Math.max(0, jump - dt);
      duck = Math.max(0, duck - dt);
      nextRow -= speed * dt;
      if (nextRow <= 0) {
        const safe = Math.floor(Math.random() * 3) - 1;
        for (const l of [-1, 0, 1]) {
          if (l === safe)
            obstacles.push(
              { lane: l, z: 0, type: "coin" },
              { lane: l, z: -0.11, type: "coin" },
            );
          else if (Math.random() < 0.83)
            obstacles.push({
              lane: l,
              z: 0,
              type:
                Math.random() < 0.36
                  ? "wall"
                  : Math.random() < 0.5
                    ? "gate"
                    : "bar",
            });
        }
        nextRow += 0.385;
      }
      for (const o of obstacles) {
        o.z += dt * speed;
        if (o.z >= 0.91 && !o.passed) {
          o.passed = true;
          if (Math.abs(x - o.lane) > 0.53) continue;
          if (o.type === "coin") {
            cash++;
            setCoins(cash);
          } else if (
            o.type === "wall" ||
            (o.type === "gate" && duck === 0) ||
            (o.type === "bar" && (jump < 0.11 || jump > 0.67))
          ) {
            collide();
            break;
          }
        }
      }
      obstacles = obstacles.filter((o) => o.z < 1.17);
    }
    function box(
      color: string,
      l: number,
      t: number,
      w: number,
      h: number,
      r = 0,
    ) {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(l, t, w, h, r);
      c.fill();
    }
    function disc(color: string, cx: number, cy: number, r: number) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
    }
    function path(color: string, lineWidth: number, ...points: number[]) {
      c.strokeStyle = color;
      c.lineWidth = lineWidth;
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2)
        c.lineTo(points[i], points[i + 1]);
      c.stroke();
    }
    const sky = c.createLinearGradient(0, 0, 0, 195);
    sky.addColorStop(0, "#18a8ef");
    sky.addColorStop(1, "#e3fafe");
    function city() {
      c.fillStyle = sky;
      c.fillRect(0, 0, width, height);
      disc("#fff6c1", 660, 66, 34);
      for (let i = 0; i < 6; i++) {
        const left =
          ((((i * 203 - distance * 0.16) % 1100) + 1100) % 1100) - 100;
        const top = 25 + ((i * 47) % 85);
        disc("#ffffffc9", left, top, 19);
        box("#ffffffc9", left - 38, top - 5, 85, 19, 12);
      }
      for (let i = 0; i < 35; i++) {
        const h = 35 + (Math.cos(73 * i) + 1) * 0.4 * Math.abs(i - 17) * 9;
        box(i % 2 ? "#699dc4" : "#97cde1", i * 27, 200 - h, 26, h);
        box("#c1ebf8", i * 27, 200 - h, 8, h);
      }
      box("#1bb5c7", 0, 194, 900, 306);
      for (const side of [-1, 1]) {
        for (let j = 12; j >= 0; j--) {
          const depth = ((j + distance / 5) % 13) / 13;
          const s = 0.1 + depth * depth;
          const bx = 450 + side * (45 + 510 * s);
          const by = 201 + 330 * depth * depth;
          const bh = (220 + Math.sin(j * 4) * 100) * s;
          box("#d5faff", bx - 80 * s, by - bh, 160 * s, bh);
          box("#579dcc", bx - 70 * s, by - bh + 13 * s, 140 * s, bh - 13 * s);
          for (let row = 1; row < bh / (s * 31); row++)
            box("#d4f1ef", bx - 78 * s, by - row * 31 * s, 156 * s, 7 * s);
        }
      }
      c.fillStyle = "#365174";
      c.beginPath();
      c.moveTo(420, 181);
      c.lineTo(480, 181);
      c.lineTo(900, 500);
      c.lineTo(0, 500);
      c.fill();
      for (let i = 0; i < 25; i++) {
        const z = ((i + distance * 0.4) % 25) / 25;
        const half = 28 + 420 * z * z;
        path(
          "#456283",
          2,
          450 - half,
          181 + 319 * z * z,
          450 + half,
          181 + 319 * z * z,
        );
      }
      for (const side of [-1, 1]) {
        path("#f8ae43", 8, 450 + side * 30, 181, 450 + side * 450, 500);
        path("#ffc45c", 6, 450 + side * 32, 176, 450 + side * 477, 455);
        path("#94d3e2", 3, 450 + side * 10, 181, 450 + side * 150, 500);
        for (let i = 0; i < 12; i++) {
          const z = ((i + distance * 0.19) % 12) / 12;
          const by = 181 + 319 * z * z,
            bx = 450 + side * (30 + 420 * z * z);
          path("#ff9833", 3 + 6 * z, bx, by, bx, by - 6 - z * z * 66);
        }
      }
    }
    function drawObstacle(o: Obstacle) {
      if (o.z < 0 || (o.type === "coin" && o.passed)) return;
      const k = o.z ** 2;
      c.save();
      c.translate(450 + o.lane * (20 + 280 * k), 181 + 319 * k);
      c.scale(0.09 + k, 0.09 + k);
      if (o.type === "coin") {
        disc("#ff9e14", 0, -55, 24);
        disc("#ffe46b", 0, -58, 22);
        disc("#ffc031", 0, -58, 15);
        box("#fff9a7", -4, -68, 8, 20, 3);
      } else if (o.type === "wall") {
        box("#123454", -91, -180, 182, 180, 13);
        box("#00c4da", -82, -170, 164, 141, 7);
        box("#13406b", -69, -156, 138, 69, 6);
        box("#dffaff", -68, -63, 136, 9);
        disc("#fcee99", -56, -22, 10);
        disc("#fcee99", 56, -22, 10);
      } else {
        const y = o.type === "bar" ? -61 : -161;
        for (const side of [-1, 1]) box("#182640", side * 85 - 6, y, 12, -y);
        box("#f55d41", -97, y, 194, 52, 4);
        for (let i = -74; i <= 74; i += 37)
          path("white", 13, i - 9, y + 43, i + 9, y + 9);
        if (o.type === "gate") {
          box("#ef503b", -97, -113, 194, 39);
          path("#fff", 8, -18, -104, 0, -87, 18, -104);
        }
      }
      c.restore();
    }
    function drawRider() {
      c.save();
      c.translate(450 + x * 252, 445);
      c.fillStyle = "#081b3c70";
      c.beginPath();
      c.ellipse(0, 1, 55, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.translate(0, -Math.sin((Math.PI * jump) / 0.76) * 124);
      c.rotate((lane - x) * 0.19);
      box("#06faff", -48, -12, 96, 10, 6);
      box("#0a234e", -50, -18, 100, 10, 6);
      if (duck > 0) c.scale(1, 0.52);
      c.lineCap = "round";
      path("#182652", 16, -9, -64, -27, -41, -20, -24);
      path("#182652", 16, 7, -63, 26, -43, 18, -24);
      for (const side of [-1, 1]) {
        path("#ff4f22", 11, side * 17, -23, side * 30, -23);
        path("#ffaf18", 14, side * 13, -95, side * 36, -77, side * 51, -89);
        disc("#13334e", side * 51, -89, 7);
      }
      box("#ffbe19", -23, -110, 46, 53, 13);
      box("#166378", -16, -99, 32, 36, 8);
      box("#00d9df", -12, -82, 24, 12, 4);
      disc("#ff7632", 0, -125, 24);
      disc("#f04d23", 10, -140, 16);
      path("#04f9f8", 7, -23, -121, -21, -139, 1, -149, 21, -139, 23, -121);
      for (const side of [-1, 1]) disc("#103852", side * 22, -122, 9);
      c.restore();
    }
    function draw(now: number) {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      let pad: Gamepad | null = null;
      try {
        pad = Array.from(navigator.getGamepads?.() || []).find(Boolean) || null;
      } catch {}
      if (pad) {
        const keys = [
          pad.axes[0] < -0.45 || pad.buttons[14]?.pressed,
          pad.buttons[0]?.pressed || pad.buttons[12]?.pressed,
          pad.buttons[1]?.pressed || pad.buttons[13]?.pressed,
          pad.axes[0] > 0.45 || pad.buttons[15]?.pressed,
          pad.buttons[9]?.pressed,
        ];
        keys.forEach((v, i) => {
          if (v && !previousKeys[i]) {
            if (i === 4 || (i === 1 && state !== "running")) toggle();
            else move(i);
          }
        });
        previousKeys = keys;
      }
      if (state === "running") advance(dt);
      city();
      obstacles.sort((a, b) => a.z - b.z).forEach(drawObstacle);
      drawRider();
      frame = requestAnimationFrame(draw);
    }
    function key(e: KeyboardEvent) {
      const n = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].indexOf(
        e.key,
      );
      if (n >= 0) {
        e.preventDefault();
        if (!e.repeat) move(n);
      }
      if (e.key === " " && !e.repeat) {
        e.preventDefault();
        if (state === "running") move(1);
        else toggle();
      }
      if (e.key === "p" && !e.repeat) toggle();
    }
    let origin = [0, 0];
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      origin = [e.clientX, e.clientY];
    };
    const up = (e: PointerEvent) => {
      const dx = e.clientX - origin[0],
        dy = e.clientY - origin[1];
      move(
        Math.max(Math.abs(dx), Math.abs(dy)) < 12
          ? 1
          : Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? 3
              : 0
            : dy > 0
              ? 2
              : 1,
      );
    };
    const blur = () => {
      if (state === "running") change("paused");
    };
    addEventListener("keydown", key);
    addEventListener("blur", blur);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("keydown", key);
      removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
    };
  }, []);
  return (
    <div className="arcade runner">
      <h2>Skyline Sprint</h2>
      <div className="scoreboard">
        <b>{meters} m</b>
        <span>
          Monedas <b>{coins}</b>
        </span>
        <span>
          Récord <b>{best} m</b>
        </span>
      </div>
      <div className="playfield">
        <canvas
          width={width}
          height={height}
          ref={canvas}
          aria-label="Circuito elevado"
        />
        {phase !== "running" && (
          <button
            className="arcadeoverlay"
            onClick={() => control.current.toggle()}
          >
            <Play fill="currentColor" />
            {phase === "ready"
              ? "Empezar"
              : phase === "paused"
                ? "Continuar"
                : "Volver a correr"}
          </button>
        )}
      </div>
      <div className="detailactions">
        {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => (
          <button
            key={i}
            aria-label={directions[i]}
            className="secondary"
            onClick={() => control.current.move(i)}
          >
            <Icon size={18} />
          </button>
        ))}
        <button
          className="primary"
          aria-label={phase === "running" ? "Pausar" : "Jugar"}
          onClick={() => control.current.toggle()}
        >
          {phase === "running" ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button
          className="secondary"
          aria-label="Reiniciar"
          onClick={() => control.current.reset()}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      <p>
        Usa las flechas o desliza en la pista para cambiar de carril, saltar o
        agacharte. Esquiva los vagones azules.
      </p>
    </div>
  );
}
