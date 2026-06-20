"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";

type Props = {
  children: React.ReactNode;
  href?: string;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  icon?: React.ReactNode;
};

const VARIANTS = {
  primary:
    "bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-semibold",
  secondary:
    "bg-gray-800 hover:bg-gray-700 text-white font-medium",
  ghost:
    "text-gray-400 hover:text-white font-medium",
};

export default function Button({
  children,
  href,
  variant = "primary",
  className = "",
  disabled,
  loading,
  onClick,
  type = "button",
  icon,
}: Props) {
  const base = `inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg transition-all text-sm active:scale-[0.97] ${VARIANTS[variant]} ${className}`;

  const content = (
    <>
      {loading ? "Procesando..." : children}
      {!loading && (icon ?? (variant === "primary" ? <ArrowRight weight="bold" className="w-4 h-4" /> : null))}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={base}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={base}
    >
      {content}
    </button>
  );
}
