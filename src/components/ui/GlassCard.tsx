import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  hover?: boolean;
};

export function GlassCard({ children, className = "", hover = false }: Props) {
  return (
    <div
      className={[
        "relative overflow-hidden rounded-3xl border border-white/10",
        "bg-[#1a0c26]/88",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.10),0_20px_50px_-36px_rgba(0,0,0,0.8)]",
        hover
          ? "transition-all duration-300 hover:-translate-y-1 hover:border-sunset/25 hover:bg-[#221033]/92"
          : "",
        className,
      ].join(" ")}
    >
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      {children}
    </div>
  );
}