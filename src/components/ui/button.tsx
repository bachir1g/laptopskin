import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "lime" | "outline" | "ghost" | "light" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink-2 active:bg-ink-3 border border-ink",
  lime: "bg-lime text-ink hover:bg-lime-deep border border-lime hover:border-lime-deep",
  outline: "bg-transparent text-ink border border-ink/25 hover:border-ink hover:bg-ink/[0.04]",
  ghost: "bg-transparent text-ink border border-transparent hover:bg-ink/[0.06]",
  light: "bg-white text-ink border border-line hover:border-ink/30",
  danger: "bg-danger text-white border border-danger hover:brightness-110",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-13 px-7 text-[15px] gap-2.5",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = ""): string {
  return `inline-flex items-center justify-center rounded-full font-medium transition-all duration-200 select-none disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap ${variants[variant]} ${sizes[size]} ${extra}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
