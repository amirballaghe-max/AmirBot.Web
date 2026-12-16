"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Cable,
  CheckCircle2,
  Download,
  Gamepad2,
  Monitor,
  RefreshCw,
  Wifi,
  Zap,
} from "lucide-react";
import { platforms } from "../lib/catalog";
import { Brand } from "./Brand";
import Remote from "./Remote";
type Status = { id: string; state: string };
export default function Connection() {
  const [ms, setMs] = useState<number | null>(null),
    [mb, setMb] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [services, setServices] = useState<Status[]>([]),
    [local, setLocal] = useState<Record<string, boolean>>({}),
    [time, setTime] = useState(""),
    [rtc, setRtc] = useState(false),
    [pad, setPad] = useState(false);
  const sequence = useRef(0);
  const run = useCallback(async () => {
    const id = ++sequence.current;
    setBusy(true);
    setErr("");
    setMs(null);
    setMb(null);
    setTime("");
    setServices([]);
    setLocal({});
    const serviceCheck = async () => {
      try {
        const res = await fetch("/api/services", {
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (id === sequence.current) setServices(data.services);
      } catch {
        if (id === sequence.current)
          setServices(platforms.map((p) => ({ id: p.id, state: "unknown" })));
      }
    };
    const localCheck = async () => {
      const entries = await Promise.all(
        platforms.map(async (p) => {
          try {
            await fetch(p.url, {
              method: "HEAD",
              mode: "no-cors",
              credentials: "omit",
              referrerPolicy: "no-referrer",
              cache: "no-store",
              signal: AbortSignal.timeout(6500),
            });
            return [p.id, true];
          } catch {
            return [p.id, false];
          }
        }),
      );
      if (sequence.current === id) setLocal(Object.fromEntries(entries));
    };
    const speed = async () => {
      try {
        const times = [];
        for (let i = 0; i < 4; i++) {
          const t = performance.now();
          const res = await fetch("/api/probe", {
            cache: "no-store",
            signal: AbortSignal.timeout(6000),
          });
          if (!res.ok || (await res.text()) !== "ok") throw Error();
          if (i) times.push(performance.now() - t);
        }
        if (id !== sequence.current) return;
        setMs(Math.round(times.sort((a, b) => a - b)[1]));
        const start = performance.now(),
          r = await fetch("/api/probe?download=1", {
            cache: "no-store",
            signal: AbortSignal.timeout(10000),
          });
        const bytes = await r.arrayBuffer();
        if (!r.ok || bytes.byteLength !== 262144) throw Error();
        if (id === sequence.current)
          setMb(
            Math.round(
              (bytes.byteLength * 8) /
                Math.max(1, performance.now() - start) /
                100,
            ) / 10,
          );
      } catch {
        if (id === sequence.current)
          setErr(
            "La prueba de red no se completó. Revisa tu conexión y comprueba que la red permita acceder a GameHub.",
          );
      }
    };
    await Promise.all([speed(), serviceCheck(), localCheck()]);
    if (sequence.current === id) {
      setBusy(false);
      setTime(
        new Date().toLocaleTimeString("es", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    }
  }, []);
  useEffect(() => {
    setRtc(typeof RTCPeerConnection !== "undefined");
    const devices = () => {
      try {
        setPad(Array.from(navigator.getGamepads?.() || []).some(Boolean));
      } catch {
        setPad(false);
      }
    };
    devices();
    addEventListener("gamepadconnected", devices);
    addEventListener("gamepaddisconnected", devices);
    void run();
    return () => {
      sequence.current++;
      removeEventListener("gamepadconnected", devices);
      removeEventListener("gamepaddisconnected", devices);
    };
  }, [run]);
  return (
    <div className="connection">
      <div className="pageheading">
        <div>
          <h1>Conexión</h1>
          <p>Diagnóstico de red y acceso remoto.</p>
        </div>
        <button className="primary" disabled={busy} onClick={run}>
          <RefreshCw size={15} className={busy ? "spin" : ""} />
          {busy ? "Comprobando…" : "Repetir prueba"}
        </button>
      </div>
      <div className="metrics">
        <div>
          <Activity />
          <span>Latencia a GameHub</span>
          <strong>
            {ms ?? "—"} <small>ms</small>
          </strong>
        </div>
        <div>
          <Download />
          <span>Descarga estimada</span>
          <strong>
            {mb ?? "—"} <small>Mbps</small>
          </strong>
        </div>
        <div>
          <Cable />
          <span>WebRTC del navegador</span>
          <strong>{rtc ? "Compatible" : "Sin soporte"}</strong>
        </div>
        <div>
          <Gamepad2 />
          <span>Mando</span>
          <strong>{pad ? "Conectado" : "Sin detectar"}</strong>
        </div>
      </div>
      {err && (
        <p role="alert" className="warning">
          {err}
        </p>
      )}
      <section className="panel">
        <div className="panelhead">
          <h2>
            <Wifi />
            Disponibilidad de servicios
          </h2>
          <small>{time ? "Última prueba · " + time : "Midiendo…"}</small>
        </div>
        <p>
          La prueba comprueba el portal desde GameHub y el acceso desde este
          navegador. La disponibilidad de cada juego depende del proveedor y de
          tu región.
        </p>
        <div className="servicelist">
          {platforms.map((p) => {
            const s = services.find((x) => x.id === p.id)?.state;
            const ok = s === "ready" && local[p.id];
            const text =
              !s || local[p.id] === undefined
                ? "Comprobando…"
                : ok
                  ? "Portal accesible"
                  : !local[p.id]
                    ? "Acceso sin confirmar"
                    : s === "unavailable"
                      ? "Portal con incidencias"
                      : "Sin confirmar";
            return (
              <div key={p.id}>
                <Brand id={p.id} />
                <strong>{p.name}</strong>
                <span className={ok ? "good" : "muted"}>{text}</span>
                {p.id !== "html" && (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={"Abrir " + p.name}
                  >
                    <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            );
          })}
        </div>
        {services.some((s) => s.state !== "ready" || local[s.id] === false) && (
          <aside className="tip">
            <strong>Si un portal no responde</strong>
            <p>
              Abre su enlace oficial para ver avisos de mantenimiento o
              requisitos de cuenta. Si solo falla en esta red, consulta los
              permisos con su administrador. El proveedor también puede limitar
              las comprobaciones automáticas.
            </p>
          </aside>
        )}
      </section>
      <Remote />
      <details className="panel">
        <summary>Controles y calidad de vídeo</summary>
        <p>
          Neon Breaker admite teclado, ratón, pantalla táctil y mandos estándar.
          Pulsa un botón del mando para activarlo. Las plataformas oficiales
          gestionan sus propios controles y la calidad de transmisión.
        </p>
        <p>
          En vídeo WHEP, WebRTC adapta la recepción. Cuando el navegador lo
          permite, GameHub ajusta el búfer según la pérdida de paquetes y la
          variación de retardo. La velocidad se estima con una descarga de 256
          KiB desde GameHub.
        </p>
      </details>
    </div>
  );
}
