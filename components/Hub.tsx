"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Gamepad2,
  Grid2X2,
  Heart,
  Layers3,
  Maximize2,
  Minimize2,
  Play,
  Search,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import {
  games,
  Game,
  Platform,
  platforms,
  platformFor,
  art,
} from "../lib/catalog";
import { Mark, Brand } from "./Brand";
import Connection from "./Connection";
import Arcade from "./Arcade";
import Orbit from "./Orbit";
type View = "explorar" | "favoritos" | "conexion";
const featured = ["forza", "fortnite", "halo", "cyberpunk", "orbit"].map((id) =>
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
    [platform, setPlatform] = useState<Platform | null>(null),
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
  const playHere = () => {
    setGame(null);
    setView("explorar");
    location.hash = "explorar";
    setPlatform("html");
    setGenre("Todos");
    setSearch("");
    requestAnimationFrame(() =>
      library.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const [portalIssue, setPortalIssue] = useState(false);
  useEffect(() => {
    setPortalIssue(false);
    if (!game || game.platform === "html") return;
    let active = true;
    fetch(platformFor(game.platform).url, {
      method: "HEAD",
      mode: "no-cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(6000),
    }).catch(() => {
      if (active) setPortalIssue(true);
    });
    return () => {
      active = false;
    };
  }, [game]);
  const go = (v: View) => {
    setView(v);
    location.hash = v;
    setPlatform(null);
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
      (!platform || platform === g.platform) &&
      (genre === "Todos" || genre === g.genre) &&
      normalize(
        [g.name, g.genre, platformFor(g.platform).name].join(" "),
      ).includes(normalize(search.trim())),
  );
  if (sort === "A–Z")
    filtered.sort((a, b) => a.name.localeCompare(b.name, "es"));
  const selectPlatform = (p: Platform) => {
    setPlatform(platform === p ? null : p);
    setGenre("Todos");
    setSearch("");
    requestAnimationFrame(() =>
      library.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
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
            Sin conexión a GameHub.{" "}
            <button onClick={playHere}>Ver juegos locales</button> ·{" "}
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
                    <Brand id={current.platform} />
                    {platformFor(current.platform).name}
                  </span>
                  <b>·</b>
                  <span>{current.genre}</span>
                  <b>·</b>
                  <span>
                    {current.id === "fortnite"
                      ? "Multijugador"
                      : current.platform === "html"
                        ? "Jugar aquí"
                        : "Un jugador"}
                  </span>
                </div>
                <p>{current.desc}</p>
                <div className="heroactions">
                  <button className="primary" onClick={() => setGame(current)}>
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
            <section className="platform-section">
              <div className="libraryhead">
                <div className="section-title">
                  <Layers3 />
                  <h2>Plataformas</h2>
                </div>
                <button className="textbtn" onClick={playHere}>
                  <Gamepad2 size={16} />
                  Jugar aquí <ArrowRight size={14} />
                </button>
              </div>
              <div className="platforms">
                {platforms.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => selectPlatform(p.id)}
                    className={
                      "platform " + (platform === p.id ? "selected" : "")
                    }
                    aria-pressed={platform === p.id}
                  >
                    <Brand id={p.id} />
                    <strong>{p.name}</strong>
                    <ChevronRight className="tileArrow" size={14} />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
        {view === "conexion" ? (
          <Connection />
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
            <div className="filters">
              <div className="chips">
                {[
                  "Todos",
                  "Acción",
                  "Aventura",
                  "Carreras",
                  "RPG",
                  "Arcade",
                  "Simulación",
                ].map((c) => (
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
                </select>
                <ChevronDown size={12} />
              </label>
            </div>
            {platform && (
              <div className="selection">
                <button onClick={() => setPlatform(null)}>
                  {platformFor(platform).name} <X size={13} />
                </button>
                {platform === "html" && (
                  <span className="offlinehint">
                    {offlineReady
                      ? "Disponibles sin conexión"
                      : "Se juegan dentro de GameHub"}
                  </span>
                )}
                {platform !== "html" && (
                  <a
                    href={platformFor(platform).url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir plataforma <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            )}
            <div className="games">
              {filtered.map((g) => (
                <article className="card" key={g.id}>
                  <button
                    className="cardopen"
                    onClick={() => setGame(g)}
                    aria-label={"Abrir " + g.name}
                  >
                    <div
                      className={"cover cover-" + g.id}
                      style={{ backgroundImage: `url(${art(g)})` }}
                    >
                      <span className="coverbadge">
                        <Brand id={g.platform} />
                        {g.platform === "html"
                          ? "Jugar aquí"
                          : platformFor(g.platform).short}
                      </span>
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
                    setPlatform(null);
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
        className={
          "gamedialog " + (game?.platform === "html" ? "arcadedialog" : "")
        }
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
            {game.platform === "html" ? (
              <>
                <button
                  className="close expandgame"
                  aria-label="Ampliar juego"
                  onClick={fullscreen}
                >
                  {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                {game.id === "neon" ? <Arcade /> : <Orbit />}
              </>
            ) : (
              <>
                <div
                  className="detailcover"
                  style={{ backgroundImage: `url(${art(game)})` }}
                />
                <div className="detailbody">
                  <div className="detailmeta">
                    <Brand id={game.platform} />
                    {platformFor(game.platform).name}
                    <span>·</span>
                    {game.genre}
                  </div>
                  <h2>{game.name}</h2>
                  <p>{game.desc}</p>
                  {portalIssue && (
                    <p className="warning">
                      El navegador no ha podido confirmar el acceso al portal.
                      Prueba su enlace oficial o revisa el diagnóstico de
                      conexión.
                    </p>
                  )}
                  <div className="handoff">
                    <ArrowUpRight size={17} />
                    <span>
                      {game.id === "fortnite"
                        ? "Xbox Cloud Gaming abre Fortnite en su sitio oficial. Requiere una red con acceso a Xbox y una región compatible."
                        : "Se abrirá la plataforma oficial en otra pestaña. Puede requerir cuenta, licencia o suscripción."}
                    </span>
                  </div>
                  <div className="detailactions">
                    <a
                      className="primary"
                      href={game.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Abrir en {platformFor(game.platform).short}
                      <ArrowUpRight size={16} />
                    </a>
                    <button
                      className="secondary"
                      aria-label="Guardar en favoritos"
                      aria-pressed={fav.includes(game.id)}
                      onClick={() => toggle(game.id)}
                    >
                      <Heart
                        size={17}
                        fill={fav.includes(game.id) ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                  <div className="alternatives">
                    {game.id === "fortnite" && (
                      <a
                        href="https://play.geforcenow.com/games?game-id=100013311"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="textbtn"
                      >
                        Fortnite en GeForce NOW <ArrowUpRight size={14} />
                      </a>
                    )}
                    <button className="textbtn" onClick={playHere}>
                      <Gamepad2 size={16} />
                      Ver juegos que funcionan aquí
                    </button>
                  </div>
                  <button
                    className="textbtn"
                    onClick={() => {
                      setGame(null);
                      go("conexion");
                    }}
                  >
                    Solucionar problemas de conexión <ArrowRight size={14} />
                  </button>
                </div>
              </>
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
