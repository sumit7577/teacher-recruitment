import Link from "next/link";
import React from "react";

import { cn } from "@/lib/cn";

type Variant = "accent" | "deep" | "outline" | "ghost" | "glass" | "ok" | "danger";
type Size = "sm" | "md" | "lg";

interface Props {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
}

const SIZES: Record<Size, string> = { sm: "btn-sm", md: "", lg: "btn-lg" };

/** The `.btn` classes as a component, for when a link and a button must look
 *  identical. Plain `className="btn btn-accent"` is just as good elsewhere. */
export const Button: React.FC<Props> = ({
  children, variant = "accent", size = "md", className = "",
  href, onClick, type = "button", disabled, loading, full,
}) => {
  const classes = cn("btn", `btn-${variant}`, SIZES[size], full && "w-full", className);

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled || loading} className={classes}>
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
};

function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

export default Button;
