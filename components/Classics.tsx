"use client";
import { useEffect, useRef, useState } from "react";
import { Chess, Square } from "chess.js";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  RotateCcw,
} from "lucide-react";

function shuffled<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const startSnake = [152, 151, 150];
function Snake() {
  const [body, setBody] = useState(startSnake),
    [food, setFood] = useState(157);
  const [phase, setPhase] = useState<
    "ready" | "running" | "paused" | "over" | "win"
  >("ready");
  const direction = useRef(1),
    next = useRef(1);
  const turn = (d: number) => {
    if (d !== -direction.current) next.current = d;
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const code = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].indexOf(
        e.key,
      );
      if (code >= 0) {
        e.preventDefault();
        turn([-1, -18, 18, 1][code]);
      }
    };
    const blur = () => setPhase((old) => (old === "running" ? "paused" : old));
    addEventListener("keydown", key);
    addEventListener("blur", blur);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("blur", blur);
    };
  }, []);
  useEffect(() => {
    if (phase !== "running") return;
    const timer = setTimeout(
      () => {
        const d = next.current;
        direction.current = d;
        const to = body[0] + d;
        const tail = to === food ? body : body.slice(0, -1);
        if (
          to < 0 ||
          to >= 324 ||
          Math.abs((body[0] % 18) - (to % 18)) > 1 ||
          tail.includes(to)
        ) {
          setPhase("over");
          return;
        }
        const updated = [to, ...tail];
        setBody(updated);
        if (to === food) {
          const free = Array.from({ length: 324 }, (_, i) => i).filter(
            (i) => !updated.includes(i),
          );
          if (!free.length) {
            setPhase("win");
            return;
          }
          setFood(free[Math.floor(Math.random() * free.length)]);
        }
      },
      Math.max(85, 185 - body.length * 3),
    );
    return () => clearTimeout(timer);
  }, [body, phase, food]);
  return (
    <>
      <p>
        Puntos · {body.length - 3}{" "}
        {phase === "over"
          ? " · Fin de la partida"
          : phase === "win"
            ? " · ¡Has ganado!"
            : ""}
      </p>
      <div className="board snake">
        {Array.from({ length: 324 }, (_, i) => (
          <span
            key={i}
            className={
              body[0] === i
                ? "head"
                : body.includes(i)
                  ? "segment"
                  : i === food
                    ? "apple"
                    : ""
            }
          />
        ))}
      </div>
      <div className="directionpad">
        {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => (
          <button
            className="secondary"
            key={i}
            aria-label={["Izquierda", "Arriba", "Abajo", "Derecha"][i]}
            onClick={() => turn([-1, -18, 18, 1][i])}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
      <button
        className="primary"
        onClick={() => {
          if (phase === "over" || phase === "win") {
            setBody(startSnake);
            setFood(157);
            next.current = direction.current = 1;
          }
          setPhase(phase === "running" ? "paused" : "running");
        }}
      >
        {phase === "running"
          ? "Pausar"
          : phase === "paused"
            ? "Continuar"
            : "Jugar"}
      </button>
    </>
  );
}
function Mines() {
  const [mines, setMines] = useState<number[]>([]),
    [open, setOpen] = useState(new Set<number>()),
    [flags, setFlags] = useState(new Set<number>()),
    [flag, setFlag] = useState(false);
  const cells = Array.from({ length: 81 }, (_, i) => i);
  const lost = mines.some((n) => open.has(n)),
    won = open.size === 71 && !lost;
  const near = (i: number) =>
    cells.filter(
      (n) =>
        n !== i &&
        Math.abs((n % 9) - (i % 9)) <= 1 &&
        Math.abs(Math.floor(n / 9) - Math.floor(i / 9)) <= 1,
    );
  function click(i: number, mark: boolean) {
    if (lost || won || open.has(i)) return;
    if (mark) {
      const next = new Set(flags);
      if (flags.has(i)) next.delete(i);
      else if (next.size < 10) next.add(i);
      setFlags(next);
      return;
    }
    if (flags.has(i)) return;
    let targets = mines;
    if (!mines.length) {
      targets = shuffled(
        cells.filter((n) => n !== i && !near(i).includes(n)),
      ).slice(0, 10);
      setMines(targets);
    }
    const revealed = new Set(open),
      stack = [i];
    while (stack.length) {
      const n = stack.pop()!;
      if (revealed.has(n) || flags.has(n)) continue;
      revealed.add(n);
      const around = near(n);
      if (!targets.includes(n) && !around.some((k) => targets.includes(k)))
        stack.push(...around);
    }
    setOpen(revealed);
  }
  return (
    <>
      <p>
        {lost
          ? "¡Mina! Fin de la partida"
          : won
            ? "¡Campo despejado!"
            : 10 - flags.size + " banderas disponibles"}
      </p>
      <div className="board mines">
        {cells.map((i) => (
          <button
            key={i}
            aria-label={"Casilla " + (i + 1)}
            className={open.has(i) ? "revealed" : ""}
            onClick={() => click(i, flag)}
            onContextMenu={(e) => {
              e.preventDefault();
              click(i, true);
            }}
          >
            {lost && mines.includes(i)
              ? "💣"
              : flags.has(i)
                ? "🚩"
                : open.has(i)
                  ? near(i).filter((n) => mines.includes(n)).length || ""
                  : ""}
          </button>
        ))}
      </div>
      <button
        className={flag ? "primary" : "secondary"}
        aria-pressed={flag}
        onClick={() => setFlag(!flag)}
      >
        <Flag size={14} />
        {flag ? "Marcar minas" : "Destapar"}
      </button>
    </>
  );
}
function puzzle() {
  const digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const map = (s: string) =>
    Array.from(s, (c) => (c === "0" ? 0 : digits[Number(c) - 1]));
  return {
    clues: map(
      "530070000600195000098000060800060003400803001700020006060000280000419005000080079",
    ),
    solution: map(
      "534678912672195348198342567859761423426853791713924856961537284287419635345286179",
    ),
  };
}
function Sudoku() {
  const [{ clues, solution }] = useState(puzzle);
  const [selected, select] = useState(clues.indexOf(0)),
    [values, write] = useState(clues);
  const won = values.every((n, i) => n === solution[i]);
  function enter(n: number) {
    if (!won) write(values.map((v, i) => (i === selected ? n : v)));
  }
  return (
    <>
      <p>
        {won
          ? "¡Sudoku completado!"
          : "Selecciona una casilla y elige una cifra."}
      </p>
      <div
        className="board sudoku"
        onKeyDown={(e) => {
          if (/^[1-9]$/.test(e.key)) enter(+e.key);
          if (e.key === "Backspace") enter(0);
        }}
      >
        {values.map((n, i) => (
          <button
            key={i}
            aria-label={"Celda " + (i + 1) + " " + (n || "vacía")}
            disabled={!!clues[i] || won}
            className={
              (i === selected ? "selected " : "") +
              (n && n !== solution[i] ? "wrong" : "")
            }
            onClick={() => select(i)}
          >
            {n || ""}
          </button>
        ))}
      </div>
      <div className="digits">
        {Array.from({ length: 10 }, (_, i) => (
          <button key={i} onClick={() => enter((i + 1) % 10)}>
            {i === 9 ? "⌫" : i + 1}
          </button>
        ))}
      </div>
    </>
  );
}
function ChessBoard() {
  const [game] = useState(() => new Chess());
  const [from, setFrom] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<Square | null>(null);
  const moves = from ? game.moves({ square: from, verbose: true }) : [];
  const icons = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
  function move(to: Square, piece?: string) {
    if (!from) return;
    game.move({ from, to, promotion: piece });
    setFrom(null);
    setPromotion(null);
  }
  function choose(square: Square) {
    if (game.isGameOver() || promotion) return;
    const chosen = moves.find((m) => m.to === square);
    if (chosen) {
      if (chosen.promotion) setPromotion(square);
      else move(square);
    } else setFrom(game.get(square)?.color === game.turn() ? square : null);
  }
  const player = game.turn() === "w" ? "blancas" : "negras";
  return (
    <>
      <p>
        {game.isCheckmate()
          ? "Jaque mate · Ganan " +
            (player === "blancas" ? "negras" : "blancas")
          : game.isDraw()
            ? "Tablas"
            : (game.isCheck() ? "Jaque · " : "") + "Turno de las " + player}
      </p>
      <div className="board chess">
        {game
          .board()
          .flat()
          .map((p, i) => {
            const square = ("abcdefgh"[i % 8] +
              (8 - Math.floor(i / 8))) as Square;
            return (
              <button
                aria-label={square}
                key={square}
                className={[
                  (i + Math.floor(i / 8)) % 2 ? "dark" : "light",
                  p?.color,
                  from === square ? "selected" : "",
                  moves.some((m) => m.to === square) ? "possible" : "",
                ].join(" ")}
                onClick={() => choose(square)}
              >
                {p ? icons[p.type] : ""}
              </button>
            );
          })}
      </div>
      {promotion && (
        <div className="digits">
          {["q", "r", "b", "n"].map((p) => (
            <button key={p} onClick={() => move(promotion, p)}>
              {icons[p as keyof typeof icons]}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
export default function Classics({
  id,
  name,
  desc,
}: {
  id: string;
  name: string;
  desc: string;
}) {
  const [round, setRound] = useState(0);
  return (
    <div className="arcade classic">
      <h2>{name}</h2>
      <p>{desc}</p>
      <section key={round}>
        {id === "chess" ? (
          <ChessBoard />
        ) : id === "mines" ? (
          <Mines />
        ) : id === "sudoku" ? (
          <Sudoku />
        ) : (
          <Snake />
        )}
      </section>
      <button className="textbtn" onClick={() => setRound(round + 1)}>
        <RotateCcw size={14} />
        Nueva partida
      </button>
    </div>
  );
}
