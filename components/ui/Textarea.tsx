import React, { forwardRef, useId } from "react";
import { useTextDirection } from "@/hooks/common/useTextDirection";
import { cn } from "@/lib/utils";
import { ComicField, comicFieldClass } from "@/components/ui/comic";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  isLoading?: boolean;
  showCharCount?: boolean;
  maxLength?: number;
  minRows?: number;
  maxRows?: number;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      isLoading,
      showCharCount = false,
      maxLength,
      minRows = 3,
      maxRows,
      value = "",
      rows,
      id,
      ...props
    },
    ref
  ) => {
    const { direction, textAlign } = useTextDirection(String(value));
    const autoId = useId();
    const fieldId = id ?? autoId;

    const currentLength = String(value).length;

    // Calculate dynamic rows if maxRows is provided
    const calculateRows = () => {
      if (rows) return rows;

      const lineCount = String(value).split("\n").length;
      const estimatedRows = Math.max(
        minRows,
        Math.min(lineCount + 1, maxRows || lineCount + 1)
      );
      return estimatedRows;
    };

    return (
      <ComicField
        id={fieldId}
        label={label}
        hint={helperText}
        error={error}
        required={props.required}
      >
        <div className="relative">
          <textarea
            id={fieldId}
            aria-invalid={!!error}
            aria-describedby={error || helperText ? `${fieldId}-msg` : undefined}
            className={cn(
              comicFieldClass,
              "min-h-[120px] resize-y disabled:cursor-not-allowed",
              error && "border-red-600",
              className
            )}
            style={{ direction, textAlign }}
            ref={ref}
            disabled={isLoading || props.disabled}
            value={value}
            rows={calculateRows()}
            maxLength={maxLength}
            {...props}
          />

          {isLoading && (
            <div className="absolute right-3 top-3" aria-hidden="true">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent motion-reduce:animate-none" />
            </div>
          )}
        </div>

        {(showCharCount || maxLength) && (
          <p
            className={cn(
              "self-end text-sm font-semibold",
              maxLength && currentLength > maxLength * 0.9
                ? currentLength >= maxLength
                  ? "text-red-500"
                  : "text-yellow-300"
                : "text-zinc-400"
            )}
          >
            {currentLength}
            {maxLength && `/${maxLength}`} characters
          </p>
        )}
      </ComicField>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
