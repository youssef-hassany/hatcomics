import React, { forwardRef, useId } from "react";
import { useTextDirection } from "@/hooks/common/useTextDirection";
import { cn } from "@/lib/utils";
import { ComicField, comicFieldClass } from "@/components/ui/comic";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = "text",
      label,
      error,
      helperText,
      isLoading,
      leftIcon,
      rightIcon,
      value = "",
      id,
      ...props
    },
    ref
  ) => {
    const { direction, textAlign } = useTextDirection(String(value));
    const autoId = useId();
    const fieldId = id ?? autoId;
    const hasMessage = Boolean(error || helperText);

    return (
      <ComicField
        id={fieldId}
        label={label}
        hint={helperText}
        error={error}
        required={props.required}
      >
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
              {leftIcon}
            </div>
          )}

          <input
            id={fieldId}
            type={type}
            aria-invalid={!!error}
            aria-describedby={hasMessage ? `${fieldId}-msg` : undefined}
            className={cn(
              comicFieldClass,
              "disabled:cursor-not-allowed",
              leftIcon && "pl-10",
              (rightIcon || isLoading) && "pr-10",
              error && "border-red-600",
              className
            )}
            style={{ direction, textAlign }}
            ref={ref}
            disabled={isLoading || props.disabled}
            value={value}
            {...props}
          />

          {rightIcon && !isLoading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500">
              {rightIcon}
            </div>
          )}

          {isLoading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent motion-reduce:animate-none" />
            </div>
          )}
        </div>
      </ComicField>
    );
  }
);

Input.displayName = "Input";

export { Input };
