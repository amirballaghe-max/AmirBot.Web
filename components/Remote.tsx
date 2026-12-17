"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Plus, Server, Trash2, X } from "lucide-react";
type ServerItem = { name: string; url: string; type: "web" | "whep" };
function safeUrl(s: string) {
  try {
    const u = new URL(s);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
      ? u.href
      : null;
  } catch {
    return null;
  }
}
function Player({ url }: { url: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("Conectando al servidor…");
  useEffect(() => {
    if (!window.RTCPeerConnection) {
      setMessage("Este navegador no admite WebRTC.");
      return;
    }
    const controller = new AbortController(),
      pc = new RTCPeerConnection();
    let session = "",
      disposed = false;
    const incoming = new MediaStream();
    const timer = setTimeout(() => {
      if (disposed || pc.connectionState === "connected") return;
      controller.abort();
      pc.close();
      setMessage(
        "Se agotó el tiempo de conexión. Revisa los permisos de red y la configuración ICE del servidor WebRTC.",
      );
    }, 15000);
    pc.ontrack = (e) => {
      if (ref.current) {
        incoming.addTrack(e.track);
        ref.current.srcObject = incoming;
        ref.current
          .play()
          .catch(() => setMessage("Pulsa reproducir en el vídeo."));
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected" || pc.connectionState === "failed")
        clearTimeout(timer);
      if (!disposed && !controller.signal.aborted)
        setMessage(
          (
            {
              connected: "En directo",
              disconnected:
                "Se interrumpió la transmisión. Cierra y vuelve a conectar.",
              failed:
                "No se pudo establecer la conexión multimedia. Comprueba los puertos y permisos del servidor.",
            } as Record<string, string>
          )[pc.connectionState] || "Conectando…",
        );
    };
    (async () => {
      try {
        pc.addTransceiver("video", { direction: "recvonly" });
        pc.addTransceiver("audio", { direction: "recvonly" });
        await pc.setLocalDescription(await pc.createOffer());
        if (pc.iceGatheringState !== "complete")
          await new Promise<void>((resolve, reject) => {
            const done = () => {
              if (pc.iceGatheringState === "complete") resolve();
            };
            pc.addEventListener("icegatheringstatechange", done);
            controller.signal.addEventListener(
              "abort",
              () => reject(Error("timeout")),
              { once: true },
            );
          });
        const res = await fetch(url, {
          method: "POST",
          body: pc.localDescription!.sdp,
          headers: {
            "Content-Type": "application/sdp",
            Accept: "application/sdp",
          },
          credentials: "omit",
          signal: controller.signal,
          redirect: "error",
        });
        if (!res.ok) throw Error("HTTP " + res.status);
        const location = res.headers.get("location");
        if (location) {
          const u = new URL(location, url);
          if (u.origin === new URL(url).origin) session = u.href;
        }
        await pc.setRemoteDescription({
          type: "answer",
          sdp: await res.text(),
        });
        let lastLost = 0,
          lastTotal = 0;
        async function tune() {
          if (disposed) return;
          const stats = await pc.getStats();
          stats.forEach((r) => {
            if (r.type === "inbound-rtp" && r.kind === "video") {
              const lost = r.packetsLost || 0,
                total = r.packetsReceived + lost,
                loss = (lost - lastLost) / Math.max(1, total - lastTotal);
              lastLost = lost;
              lastTotal = total;
              for (const rx of pc.getReceivers()) {
                if ("jitterBufferTarget" in rx)
                  try {
                    (
                      rx as RTCRtpReceiver & { jitterBufferTarget: number }
                    ).jitterBufferTarget =
                      loss > 0.02 || r.jitter > 0.04 ? 140 : 50;
                  } catch {}
              }
            }
          });
        }
        while (
          !disposed &&
          !controller.signal.aborted &&
          pc.connectionState !== "failed"
        ) {
          await tune();
          await new Promise((r) => setTimeout(r, 2500));
        }
      } catch {
        clearTimeout(timer);
        if (!disposed && !controller.signal.aborted) {
          setMessage(
            "No se pudo recibir el vídeo. Comprueba la URL WHEP, el permiso de origen (CORS) y la conectividad del servidor.",
          );
          pc.close();
        }
      }
    })();
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller.abort();
      pc.close();
      if (session)
        void fetch(session, {
          method: "DELETE",
          credentials: "omit",
          keepalive: true,
        }).catch(() => {});
    };
  }, [url]);
  return (
    <div>
      <p role="status">{message}</p>
      <video
        autoPlay
        playsInline
        muted
        controls
        ref={ref}
        className="remotevideo"
      />
    </div>
  );
}
export default function Remote() {
  const [items, setItems] = useState<ServerItem[]>([]),
    [adding, setAdding] = useState(false),
    [name, setName] = useState(""),
    [url, setUrl] = useState(""),
    [type, setType] = useState<"web" | "whep">("web"),
    [error, setError] = useState(""),
    [playing, setPlaying] = useState("");
  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem("gamehub-servers") || "[]");
      if (Array.isArray(list))
        setItems(
          list.filter(
            (x) =>
              x &&
              typeof x.name === "string" &&
              safeUrl(x.url) &&
              ["web", "whep"].includes(x.type),
          ),
        );
    } catch {}
  }, []);
  function save(list: ServerItem[]) {
    setItems(list);
    try {
      localStorage.setItem("gamehub-servers", JSON.stringify(list));
    } catch {
      setError("Los cambios solo se conservarán durante esta sesión.");
    }
  }
  return (
    <section className="panel">
      <div className="panelhead">
        <h2>
          <Server />
          Servidores autorizados
        </h2>
        <button
          className="secondary compact"
          onClick={() => {
            setAdding(!adding);
            setError("");
          }}
        >
          {adding ? <X size={14} /> : <Plus size={14} />}{" "}
          {adding ? "Cancelar" : "Añadir"}
        </button>
      </div>
      <p>
        Conecta un cliente web remoto o un flujo de vídeo WebRTC de un servidor
        que tengas permiso para usar.
      </p>
      {items.map((s, i) => (
        <div className="serverrow" key={s.url}>
          <div>
            <strong>{s.name}</strong>
            <small>
              {new URL(s.url).host} ·{" "}
              {s.type === "whep" ? "WebRTC (WHEP)" : "Cliente web"}
            </small>
          </div>
          {s.type === "web" ? (
            <a
              className="iconbtn"
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={"Abrir " + s.name}
            >
              <ArrowUpRight size={18} />
            </a>
          ) : (
            <button
              className="textbtn"
              onClick={() => setPlaying(playing === s.url ? "" : s.url)}
            >
              {playing === s.url ? "Desconectar" : "Ver vídeo"}
            </button>
          )}
          <button
            aria-label={"Eliminar " + s.name}
            className="iconbtn"
            onClick={() => {
              if (playing === s.url) setPlaying("");
              save(items.filter((_, idx) => idx !== i));
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      {adding && (
        <form
          className="serverform"
          onSubmit={(e) => {
            e.preventDefault();
            const valid = safeUrl(url);
            if (!valid || !name.trim()) {
              setError(
                "Introduce un nombre y una URL HTTPS sin credenciales, parámetros ni fragmentos.",
              );
              return;
            }
            if (items.some((s) => s.url === valid)) {
              setError("Este servidor ya está guardado.");
              return;
            }
            setError("");
            save([...items, { name: name.trim(), type, url: valid }]);
            setAdding(false);
            setName("");
            setUrl("");
          }}
        >
          <label>
            Nombre
            <input
              required
              maxLength={70}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mi servidor"
            />
          </label>
          <label>
            Tipo de acceso
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "web" | "whep")}
            >
              <option value="web">Cliente web interactivo</option>
              <option value="whep">Vídeo WebRTC (WHEP)</option>
            </select>
          </label>
          <label>
            Dirección HTTPS
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://servidor.ejemplo/"
            />
          </label>
          <button className="primary">Guardar servidor</button>
        </form>
      )}
      {error && (
        <p role="alert" className="warntext">
          {error}
        </p>
      )}
      {playing && <Player url={playing} />}
    </section>
  );
}
