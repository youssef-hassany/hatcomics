"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import type { ShadowColor } from "@/components/ui/comic/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  /** Hard-shadow colour; defaults to the variant's. Use "light"/"orange" on dark panels. */
  shadow?: ShadowColor;
  isLoading?: boolean;
  children: React.ReactNode;
}

const variantMap = {
  primary: "primary",
  secondary: "outline",
  outline: "yellow",
  danger: "danger",
} as const;

/**
 * Form/action button with a loading state, drawn by the comic kit's ComicButton.
 * Defaults to the native `type="submit"` so it keeps working inside forms.
 * For links or other kit variants, use ComicButton directly.
 */
export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "sm",
  isLoading = false,
  disabled,
  type = "submit",
  children,
  ...props
}) => (
  <ComicButton
    variant={variantMap[variant]}
    size={size}
    type={type}
    disabled={disabled || isLoading}
    aria-busy={isLoading || undefined}
    {...props}
  >
    {children}
    {isLoading && (
      <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
    )}
  </ComicButton>
);
