"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownWideNarrow,
  RotateCcw,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Gamepad2,
  Grid2X2,
  Heart,
  Shuffle,
  Maximize2,
  Minimize2,
  Play,
  Search,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { games, Game, genres, art } from "../lib/catalog";
import { Mark } from "./Brand";
import Skyline from "./Skyline";
import Classics from "./Classics";
import Connection from "./Connection";
import Arcade from "./Arcade";
import Orbit from "./Orbit";
type View = "explorar" | "favoritos" | "conexion";
const featured = ["skyline", "snake", "orbit", "chess", "neon"].map((id) =>
  games.find((g) => g.id === id)!,
);
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export default function Hub() {
  const [view, setView] = useState<View>("explorar"),
    [slide, setSlide] = useState(0),
    [fav, setFav] = useState<string[]>([]),
    [genre, setGenre] = useState("Todos"),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("Destacados"),
    [game, setGame] = useState<Game | null>(null),
    [online, setOnline] = useState(true),
    [full, setFull] = useState(false),
    [notice, setNotice] = useState("");
  const modal = useRef<HTMLDialogElement>(null),
    searchBox = useRef<HTMLInputElement>(null),
    library = useRef<HTMLElement>(null);
  const current = featured[slide];
  const [offlineReady, setOfflineReady] = useState(false);
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    const message = (e: MessageEvent) => {
      if (e.data === "gamehub-offline-ready") setOfflineReady(true);
    };
    navigator.serviceWorker.addEventListener("message", message);
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const resources = performance
          .getEntriesByType("resource")
          .map((r) => r.name);
        reg.active?.postMessage({ type: "cache-games", resources });
      })
      .catch(() => {});
    return () =>
      navigator.serviceWorker.removeEventListener("message", message);
  }, []);
  const go = (v: View) => {
    setView(v);
    location.hash = v;

    setGenre("Todos");
    setSearch("");
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("gamehub-favorites") || "[]",
      );
      if (Array.isArray(saved))
        setFav(saved.filter((x) => games.some((g) => g.id === x)));
    } catch {}
    const hash = () => {
      const v = location.hash.slice(1);
      setView(v === "favoritos" || v === "conexion" ? v : "explorar");
    };
    hash();
    let active = true;
    let serial = 0;
    const ping = async () => {
      const n = ++serial;
      if (!navigator.onLine) {
        setOnline(false);
        return;
      }
      try {
        const r = await fetch("/api/probe", {
          cache: "no-store",
          signal: AbortSignal.timeout(6500),
        });
        if (active && n === serial)
          setOnline(r.ok && r.headers.get("X-GameHub-Probe") === "1");
      } catch {
        if (active && n === serial) setOnline(false);
      }
    };
    const check = () => {
      if (!document.hidden) void ping();
    };
    check();
    const timer = setInterval(check, 60000);
    const fs = () => setFull(Boolean(document.fullscreenElement));
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        ) &&
        !modal.current?.open &&
        searchBox.current
      ) {
        e.preventDefault();
        searchBox.current.focus();
      }
    };
    addEventListener("hashchange", hash);
    addEventListener("online", ping);
    addEventListener("offline", ping);
    document.addEventListener("visibilitychange", check);
    document.addEventListener("fullscreenchange", fs);
    addEventListener("keydown", shortcut);
    return () => {
      active = false;
      clearInterval(timer);
      removeEventListener("hashchange", hash);
      removeEventListener("online", ping);
      removeEventListener("offline", ping);
      document.removeEventListener("visibilitychange", check);
      document.removeEventListener("fullscreenchange", fs);
      removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    document.title =
      "GameHub Cloud · " +
      { explorar: "Explorar", favoritos: "Favoritos", conexion: "Conexión" }[
        view
      ];
  }, [view]);
  useEffect(() => {
    if (game) modal.current?.showModal();
    else modal.current?.close();
  }, [game]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(t);
  }, [notice]);
  const toggle = useCallback((id: string) => {
    setFav((old) => {
      const values = old.includes(id)
        ? old.filter((x) => x !== id)
        : [...old, id];
      try {
        localStorage.setItem("gamehub-favorites", JSON.stringify(values));
      } catch {
        setNotice(
          "El navegador solo permite guardar favoritos durante esta sesión.",
        );
      }
      return values;
    });
  }, []);
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setNotice("Este navegador no permite la pantalla completa aquí.");
    }
  };
  const filtered = games.filter(
    (g) =>
      (view !== "favoritos" || fav.includes(g.id)) &&
      (genre === "Todos" || genre === g.genre) &&
      normalize([g.name, g.genre, g.id].join(" ")).includes(
        normalize(search.trim()),
      ),
  );
  if (sort === "A–Z")
    filtered.sort((a, b) => a.name.localeCompare(b.name, "es"));
  const [round, restart] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    try {
      const history = JSON.parse(
        localStorage.getItem("gamehub-recent") || "[]",
      );
      if (Array.isArray(history))
        setRecent(
          history.filter((id) => games.some((g) => g.id === id)).slice(0, 8),
        );
    } catch {}
  }, []);
  function playGame(chosen: Game) {
    const history = [
      chosen.id,
      ...recent.filter((id) => id !== chosen.id),
    ].slice(0, 8);
    setRecent(history);
    try {
      localStorage.setItem("gamehub-recent", JSON.stringify(history));
    } catch {}
    setGame(chosen);
  }
  if (sort === "Recientes")
    filtered.sort(
      (a, b) =>
        (recent.includes(a.id) ? recent.indexOf(a.id) : 99) -
        (recent.includes(b.id) ? recent.indexOf(b.id) : 99),
    );
  return (
    <>
      <header className="top">
        <div className="topin">
          <a
            className="logo"
            href="#explorar"
            onClick={() => go("explorar")}
            aria-label="GameHub Cloud, inicio"
          >
            <Mark />
            <span>
              GameHub <em>Cloud</em>
            </span>
          </a>
          <nav aria-label="Principal">
            {(
              [
                ["explorar", "Explorar", Compass],
                ["favoritos", "Favoritos", Heart],
                ["conexion", "Conexión", Activity],
              ] as const
            ).map(([v, t, Icon]) => (
              <button
                key={v}
                className={view === v ? "nav active" : "nav"}
                aria-current={view === v ? "page" : undefined}
                onClick={() => go(v)}
              >
                <Icon size={17} />
                {t}
              </button>
            ))}
          </nav>
          <div className="toptools">
            <button
              className={"status " + (!online ? "off" : "")}
              onClick={() => go("conexion")}
            >
              {online ? <span className="liveDot" /> : <WifiOff size={12} />}{" "}
              {online ? "En línea" : "Sin conexión"}
            </button>
            <span className="divider" />
            <button
              className="square"
              onClick={fullscreen}
              title={full ? "Salir de pantalla completa" : "Pantalla completa"}
              aria-label={
                full ? "Salir de pantalla completa" : "Pantalla completa"
              }
            >
              {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
          </div>
        </div>
      </header>
      <main>
        {!online && (
          <div className="warning">
            Estás jugando sin conexión.{" "}
            <button onClick={() => go("conexion")}>Ver diagnóstico</button>
          </div>
        )}
        {view === "explorar" && (
          <>
            <section
              className={"hero hero-" + current.id}
              aria-label="Juegos destacados"
              style={{ backgroundImage: `url(${art(current)})` }}
            >
              <div className="heroin" key={current.id}>
                <span className="featuretag">
                  <Zap size={12} fill="currentColor" /> JUEGO DESTACADO
                </span>
                <h1>{current.name}</h1>
                <div className="herometa">
                  <span>
                    <Gamepad2 size={16} /> {current.genre}
                  </span>
                  <b>·</b>
                  <span>
                    {current.id === "chess" ? "Dos jugadores" : "Un jugador"}
                  </span>
                </div>
                <p>{current.desc}</p>
                <div className="heroactions">
                  <button className="primary" onClick={() => playGame(current)}>
                    <Play size={16} fill="currentColor" />
                    Jugar ahora
                  </button>
                  <button
                    className={
                      "secondary " + (fav.includes(current.id) ? "chosen" : "")
                    }
                    aria-pressed={fav.includes(current.id)}
                    onClick={() => toggle(current.id)}
                  >
                    <Heart
                      size={16}
                      fill={fav.includes(current.id) ? "currentColor" : "none"}
                    />
                    {fav.includes(current.id) ? "En favoritos" : "Favorito"}
                  </button>
                </div>
              </div>
              <div className="herobottom">
                <div className="dots">
                  {featured.map((g, i) => (
                    <button
                      onClick={() => setSlide(i)}
                      key={g.id}
                      aria-label={"Mostrar " + g.name}
                      aria-pressed={slide === i}
                      className={slide === i ? "lit" : ""}
                    />
                  ))}
                </div>
                <div className="arrows">
                  <button
                    aria-label="Destacado anterior"
                    onClick={() =>
                      setSlide((slide + featured.length - 1) % featured.length)
                    }
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    aria-label="Destacado siguiente"
                    onClick={() => setSlide((slide + 1) % featured.length)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
        {view === "conexion" ? (
          <Connection offlineReady={offlineReady} />
        ) : (
          <section className="library" ref={library}>
            <div className="libraryhead">
              <div className="section-title">
                {view === "favoritos" ? <Heart /> : <Gamepad2 />}
                <h2>
                  {view === "favoritos"
                    ? "Mis favoritos"
                    : "Biblioteca de juegos"}
                </h2>
                <span className="count">{filtered.length}</span>
              </div>
              <div className="librarytools">
                <button
                  className="random"
                  disabled={!filtered.length}
                  onClick={() =>
                    playGame(
                      filtered[Math.floor(Math.random() * filtered.length)],
                    )
                  }
                >
                  <Shuffle size={15} />
                  Aleatorio
                </button>
                <label className="search">
                  <Search size={16} />
                  <input
                    aria-label="Buscar juegos"
                    ref={searchBox}
                    placeholder="Buscar juegos..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search ? (
                    <button
                      aria-label="Borrar búsqueda"
                      onClick={() => setSearch("")}
                    >
                      <X size={14} />
                    </button>
                  ) : (
                    <kbd>/</kbd>
                  )}
                </label>
              </div>
            </div>
            <div className="filters">
              <div className="chips">
                {genres.map((c) => (
                  <button
                    key={c}
                    aria-pressed={genre === c}
                    className={genre === c ? "chip on" : "chip"}
                    onClick={() => setGenre(c)}
                  >
                    {c === "Todos" && <Grid2X2 size={12} />} {c}
                  </button>
                ))}
              </div>
              <label className="sort">
                <ArrowDownWideNarrow size={16} />
                <select
                  aria-label="Ordenar juegos"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option>Destacados</option>
                  <option>A–Z</option>
                  <option>Recientes</option>
                </select>
                <ChevronDown size={12} />
              </label>
            </div>
            <div className="games">
              {filtered.map((g) => (
                <article className="card" key={g.id}>
                  <button
                    className="cardopen"
                    onClick={() => playGame(g)}
                    aria-label={"Abrir " + g.name}
                  >
                    <div
                      className={
                        "cover cover-" +
                        g.id +
                        (g.sprite === undefined ? "" : " retro")
                      }
                      style={
                        g.sprite === undefined
                          ? { backgroundImage: `url(${art(g)})` }
                          : {
                              backgroundImage: `linear-gradient(120deg,hsl(${(g.sprite * 67) % 360} 70% 40% / .35), transparent 80%)`,
                            }
                      }
                    >
                      {g.sprite !== undefined && (
                        <span
                          className="snapshot"
                          style={{
                            backgroundPosition: `${((g.sprite % 10) * 100) / 9}% ${(Math.floor(g.sprite / 10) * 100) / 9}%`,
                          }}
                        />
                      )}
                      <span className="playhover">
                        <Play size={22} fill="currentColor" />
                      </span>
                    </div>
                    <div className="cardinfo">
                      <h3>{g.name}</h3>
                      <span>{g.genre}</span>
                    </div>
                  </button>
                  <button
                    className={"heart " + (fav.includes(g.id) ? "saved" : "")}
                    onClick={() => toggle(g.id)}
                    aria-pressed={fav.includes(g.id)}
                    aria-label={
                      (fav.includes(g.id)
                        ? "Quitar de favoritos "
                        : "Añadir a favoritos ") + g.name
                    }
                  >
                    <Heart
                      size={16}
                      fill={fav.includes(g.id) ? "currentColor" : "none"}
                    />
                  </button>
                </article>
              ))}
            </div>
            {!filtered.length && (
              <div className="empty">
                {view === "favoritos" && !fav.length ? (
                  <Heart size={30} />
                ) : (
                  <Search size={30} />
                )}
                <h3>
                  {view === "favoritos" && !fav.length
                    ? "Guarda tus juegos favoritos"
                    : "No se encontraron juegos"}
                </h3>
                <p>
                  {view === "favoritos" && !fav.length
                    ? "Pulsa el corazón de una carátula para verla aquí."
                    : "Prueba con otro nombre o cambia los filtros."}
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    if (view === "favoritos" && !fav.length) go("explorar");

                    setGenre("Todos");
                    setSearch("");
                  }}
                >
                  {view === "favoritos" && !fav.length
                    ? "Explorar juegos"
                    : "Limpiar filtros"}
                </button>
              </div>
            )}
          </section>
        )}
      </main>
      <footer>
        <span>
          <Cloud size={16} />
          GameHub Cloud
        </span>
        <a href="/credits.html" target="_blank" rel="noopener">
          Créditos y licencias
        </a>
        <button onClick={() => go("conexion")}>
          Estado de conexión <ArrowUpRight size={13} />
        </button>
      </footer>
      <dialog
        aria-label={game?.name || "Ficha del juego"}
        ref={modal}
        onClose={() => setGame(null)}
        onClick={(e) => {
          if (e.target === modal.current) setGame(null);
        }}
        className="gamedialog arcadedialog"
      >
        {game && (
          <>
            <button
              className="close"
              aria-label="Cerrar juego"
              onClick={() => setGame(null)}
            >
              <X size={19} />
            </button>
            <button
              className="close expandgame"
              aria-label="Ampliar juego"
              onClick={fullscreen}
            >
              {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            {game.sprite !== undefined ? (
              <div className="arcade mini">
                <h2>{game.name}</h2>
                <p>{game.desc}</p>
                <iframe
                  key={round}
                  title={game.name}
                  src={"/arcade/index.html#" + game.id}
                  onLoad={(e) => e.currentTarget.focus()}
                />
                <div className="minifoot">
                  <span>Toca el juego para empezar</span>
                  <button
                    className="textbtn"
                    onClick={() => restart(round + 1)}
                  >
                    <RotateCcw size={14} />
                    Reiniciar
                  </button>
                </div>
              </div>
            ) : game.id === "neon" ? (
              <Arcade />
            ) : game.id === "orbit" ? (
              <Orbit />
            ) : game.id === "skyline" ? (
              <Skyline />
            ) : (
              <Classics {...game} />
            )}
          </>
        )}
      </dialog>
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}
