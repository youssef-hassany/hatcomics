"use client";

import Link from "next/link";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import { display } from "./fonts";
import { cn, hardShadow, type ShadowColor } from "./utils";

type Variant = "primary" | "yellow" | "ink" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

type Common = {
  variant?: Variant;
  size?: Size;
  /** Defaults to a sensible shadow for the variant. */
  shadow?: ShadowColor;
  /** Icon shown after the label; nudges right on hover. */
  icon?: ReactNode;
  className?: string;
  children?: ReactNode;
};

type AsButton = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> & {
    href?: undefined;
  };
type AsLink = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common | "href"> & {
    href: string;
  };

export type ComicButtonProps = AsButton | AsLink;

const variants: Record<Variant, { cls: string; shadow: ShadowColor }> = {
  primary: { cls: "bg-orange-600 text-white border-black", shadow: "ink" },
  yellow: { cls: "bg-yellow-300 text-black border-black", shadow: "ink" },
  ink: { cls: "bg-black text-yellow-300 border-black", shadow: "light" },
  outline: {
    cls: "bg-transparent text-zinc-100 border-zinc-100 hover:bg-zinc-900",
    shadow: "orange",
  },
  danger: { cls: "bg-red-600 text-white border-black", shadow: "ink" },
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-1.5 text-lg",
  md: "px-7 py-3 text-2xl",
  lg: "px-9 py-4 text-3xl",
};

/**
 * Chunky outlined button with a hard shadow that "presses" on click.
 * Pass `href` to render a Next.js <Link>.
 * Works as a child of Clerk's <SignUpButton>:
 *   <SignUpButton><ComicButton>Join</ComicButton></SignUpButton>
 */
export function ComicButton({
  variant = "primary",
  size = "md",
  shadow,
  icon,
  className,
  children,
  ...rest
}: ComicButtonProps) {
  const v = variants[variant];
  const classes = cn(
    display.className,
    "group inline-flex items-center justify-center gap-2 border-4 tracking-wide",
    "transition-transform motion-reduce:transition-none hover:-translate-y-0.5",
    "active:translate-x-1 active:translate-y-1 active:shadow-none",
    "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300",
    "disabled:opacity-50 disabled:pointer-events-none",
    sizes[size],
    v.cls,
    hardShadow(shadow ?? v.shadow, size),
    className
  );

  const content = (
    <>
      {children}
      {icon && (
        <span className="transition-transform motion-reduce:transition-none group-hover:translate-x-1">
          {icon}
        </span>
      )}
    </>
  );

  if ("href" in rest && rest.href) {
    const { href, ...anchor } = rest as Omit<AsLink, keyof Common>;
    return (
      <Link href={href} className={classes} {...anchor}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      {...(rest as Omit<AsButton, keyof Common>)}
    >
      {content}
    </button>
  );
}
