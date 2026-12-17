import { Gamepad2 } from "lucide-react";

export function Mark() {
  return (
    <span className="logomark" aria-hidden="true">
      <Gamepad2 size={32} strokeWidth={2.8} />
      <i />
      <b />
    </span>
  );
}
