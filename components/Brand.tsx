import { Gamepad2, Ghost } from "lucide-react";
import { Platform } from "../lib/catalog";
export function Mark() {
  return (
    <span className="logomark" aria-hidden="true">
      <Gamepad2 size={32} strokeWidth={2.8} />
      <i />
      <b />
    </span>
  );
}
export function Brand({ id }: { id: Platform }) {
  if (id === "poki")
    return (
      <span aria-hidden className="brand poki">
        p
      </span>
    );
  if (id === "crazy")
    return (
      <span aria-hidden className="brand crazy">
        <Ghost fill="currentColor" strokeWidth={2.8} />
      </span>
    );
  return (
    <span
      aria-hidden
      className={"brand " + id}
      style={{ maskImage: "url(/brands/" + id + ".svg)" }}
    />
  );
}
