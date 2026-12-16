import { randomBytes } from "node:crypto";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const sample = randomBytes(256 * 1024);
export function GET(req: Request) {
  const download = new URL(req.url).searchParams.get("download") === "1";
  return new Response(download ? new Uint8Array(sample) : "ok", {
    headers: {
      "Cache-Control": "no-store, no-transform",
      "Content-Type": download ? "application/octet-stream" : "text/plain",
      "X-GameHub-Probe": "1",
    },
  });
}
