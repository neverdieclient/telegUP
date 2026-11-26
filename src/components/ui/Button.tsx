import { motion } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "violet" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  full?: boolean;
};

const variants: Record<Variant, string> = {
  /* объёмная «закатная» кнопка: глянцевый блик сверху + свечение снизу */
  primary:
    "bg-gradient-to-b from-gold via-neon to-neon-dim text-black " +
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-2px_6px_rgba(0,0,0,0.25),0_10px_34px_-10px_rgba(255,106,43,0.9)] " +
    "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-2px_6px_rgba(0,0,0,0.2),0_16px_46px_-10px_rgba(255,46,147,0.95)]",
  violet:
    "bg-gradient-to-b from-[#c084fc] via-violet to-violet-dim text-white " +
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_34px_-12px_rgba(168,85,247,0.95)] " +
    "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_14px_44px_-10px_rgba(168,85,247,1)]",
  ghost:
    "bg-white/8 text-white/90 border border-white/12 backdrop-blur " +
    "hover:bg-white/14 hover:border-white/25 hover:shadow-[0_10px_30px_-16px_rgba(255,255,255,0.5)]",
  outline:
    "bg-transparent text-white/85 border border-white/15 hover:bg-white/6 hover:border-white/35",
  danger:
    "bg-mythic/15 text-mythic border border-mythic/30 hover:bg-mythic/25 hover:shadow-[0_10px_30px_-16px_rgba(255,61,110,0.9)]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[12.5px] rounded-full gap-1.5",
  md: "h-11 px-5 text-sm rounded-full gap-2",
  lg: "h-14 px-8 text-[15px] rounded-full gap-2.5",
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  full,
  className = "",
  children,
  ...rest
}: Props) {
  return (
    <motion.button
      whileHover={rest.disabled ? undefined : { y: -1 }}
      whileTap={rest.disabled ? undefined : { scale: 0.975 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={[
        "relative inline-flex select-none items-center justify-center font-semibold tracking-tight",
        "transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none",
        variants[variant],
        sizes[size],
        full ? "w-full" : "",
        className,
      ].join(" ")}
      {...(rest as object)}
    >
      {icon}
      {children}
    </motion.button>
  );
}