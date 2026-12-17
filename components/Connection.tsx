"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Cable,
  Download,
  Gamepad2,
  Monitor,
  RefreshCw,
  Wifi,
  Zap,
} from "lucide-react";
import Remote from "./Remote";
export default function Connection({
  offlineReady,
}: {
  offlineReady: boolean;
}) {
  const [ms, setMs] = useState<number | null>(null),
    [mb, setMb] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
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
    await speed();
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
            Juegos sin conexión
          </h2>
          <small>{time && "Última prueba · " + time}</small>
        </div>
        <p>
          {offlineReady
            ? "Los juegos están guardados en este navegador. Puedes jugar sin conexión."
            : "Al abrir la web con internet, los juegos se guardan automáticamente si el navegador permite almacenamiento sin conexión."}
        </p>
      </section>
      <Remote />
      <details className="panel">
        <summary>Controles y calidad de vídeo</summary>
        <p>
          Todos los juegos se abren en GameHub. En los minijuegos de ABA Games,
          toca la pantalla o haz clic para empezar. Los juegos de una pulsación
          también admiten la barra espaciadora. Skyline Sprint, Neon Breaker y
          Orbit Rush admiten mandos estándar.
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
