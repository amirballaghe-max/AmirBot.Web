import { fetch as request, EnvHttpProxyAgent } from "undici";
import { platforms } from "../../../lib/catalog";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const dispatcher = new EnvHttpProxyAgent();
async function probeAll() {
  return Promise.all(
    platforms.map(async (p) => {
      if (p.id === "html") return { id: p.id, state: "ready" };
      try {
        const response = await request(p.url, {
          method: "GET",
          dispatcher,
          signal: AbortSignal.timeout(6000),
          headers: { "user-agent": "GameHubCloud/1.0 (service availability)" },
        });
        await response.body?.cancel();
        return {
          id: p.id,
          state: response.ok
            ? "ready"
            : response.status >= 500
              ? "unavailable"
              : "unknown",
        };
      } catch {
        return { id: p.id, state: "unknown" };
      }
    }),
  );
}
let cache: { time: number; results: ReturnType<typeof probeAll> } | undefined;
export async function GET() {
  if (!cache || Date.now() - cache.time > 120000)
    cache = { time: Date.now(), results: probeAll() };
  return Response.json(
    { checkedAt: cache.time, services: await cache.results },
    { headers: { "Cache-Control": "no-store" } },
  );
}
