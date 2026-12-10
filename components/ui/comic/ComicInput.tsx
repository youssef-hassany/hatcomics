"use client";

import { useId } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { ChevronDown } from "lucide-react";
import { display } from "./fonts";
import { cn } from "./utils";
import { FormMessage } from "./FormMessage";

type FieldProps = {
  label?: string;
  hint?: string;
  /** Say what went wrong and how to fix it, e.g. "Add a title before posting." */
  error?: string;
};

/** Shared field look, also used by `ui/Input` and `ui/Textarea`. */
export const comicFieldClass =
  "w-full bg-white text-black placeholder-zinc-500 border-4 border-black px-4 py-3 text-lg font-medium " +
  "shadow-[4px_4px_0_0_#ea580c] transition-shadow motion-reduce:transition-none " +
  "focus:outline-none focus:shadow-[6px_6px_0_0_#facc15] disabled:opacity-60";

/** Label + control + hint/error wrapper. Exported for inputs that need extras (icons, char count). */
export function ComicField({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FieldProps & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={id} className={cn(display.className, "text-xl tracking-wide")}>
          {label}
          {required && <span className="ml-1 text-orange-500" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <FormMessage id={`${id}-msg`} tone="error">
          {error}
        </FormMessage>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="text-base text-zinc-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Text input. Looks right on dark and light pages. */
export function ComicInput({
  label,
  hint,
  error,
  className,
  id,
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <ComicField id={fid} label={label} hint={hint} error={error} required={rest.required}>
      <input
        id={fid}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        className={cn(comicFieldClass, error && "!border-red-600", className)}
        {...rest}
      />
    </ComicField>
  );
}

/** Multi-line input for posts and reviews. */
export function ComicTextarea({
  label,
  hint,
  error,
  className,
  id,
  rows = 5,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <ComicField id={fid} label={label} hint={hint} error={error} required={rest.required}>
      <textarea
        id={fid}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${fid}-msg` : undefined}
        className={cn(comicFieldClass, "resize-y", error && "!border-red-600", className)}
        {...rest}
      />
    </ComicField>
  );
}

/** Dropdown select with the same look as ComicInput. Pass <option>s as children. */
export function ComicSelect({
  label,
  hint,
  error,
  className,
  id,
  children,
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <ComicField id={fid} label={label} hint={hint} error={error} required={rest.required}>
      <div className="relative">
        <select
          id={fid}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${fid}-msg` : undefined}
          className={cn(comicFieldClass, "cursor-pointer appearance-none pr-11", error && "!border-red-600", className)}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={3}
          className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-black"
        />
      </div>
    </ComicField>
  );
}
