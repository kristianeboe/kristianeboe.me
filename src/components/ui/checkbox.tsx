"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { CheckIcon } from "lucide-react";

import { cn } from "./lib/utils";

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive relative size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none after:absolute after:-inset-1 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="group flex items-center justify-center text-current transition-none"
      >
        <CheckIcon className="size-3.5 group-data-[state=indeterminate]:hidden" />
        <span
          aria-hidden
          className="hidden h-0.5 w-2.5 bg-current group-data-[state=indeterminate]:block"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };

export function CheckboxField({
  label,
  description,
  id,
  ...props
}: React.ComponentProps<typeof Checkbox> & {
  label: React.ReactNode;
  description?: React.ReactNode;
}) {
  const fallback = React.useId();
  const controlId = id ?? fallback;
  return (
    <label
      htmlFor={controlId}
      className="flex min-h-11 items-center gap-3 has-disabled:cursor-not-allowed"
    >
      <Checkbox
        id={controlId}
        aria-describedby={description ? fallback + "-description" : undefined}
        {...props}
      />
      <span className="text-sm font-medium">
        {label}
        {description && (
          <span
            id={fallback + "-description"}
            className="text-muted-foreground block text-xs font-normal"
          >
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
