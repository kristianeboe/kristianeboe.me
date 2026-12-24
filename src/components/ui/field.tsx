"use client";

// Use register for native controls and Controller for composite inputs.
// Generate a unique base ID with useId for each mounted field.
import type * as React from "react";
export function getFormFieldIds(baseId: string) {
  return {
    controlId: `${baseId}-control`,
    labelId: `${baseId}-label`,
    descriptionId: `${baseId}-description`,
    errorId: `${baseId}-error`,
  } as const;
}

export function mergeAriaDescribedBy(
  ...values: (string | undefined)[]
): string | undefined {
  const ids = values
    .flatMap((value) => value?.split(/\s+/) ?? [])
    .filter(Boolean);
  return ids.length ? [...new Set(ids)].join(" ") : undefined;
}

interface FieldControlA11yOptions {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  hasDescription?: boolean;
  hasError?: boolean;
}

/** Compose a caller's IDs and ARIA attributes with the shared field contract. */
export function getFieldControlA11yProps(
  baseId: string,
  options: FieldControlA11yOptions = {},
) {
  const ids = getFormFieldIds(baseId);
  return {
    id: options.id ?? ids.controlId,
    "aria-describedby": mergeAriaDescribedBy(
      options.hasDescription ? ids.descriptionId : undefined,
      options.hasError ? ids.errorId : undefined,
      options["aria-describedby"],
    ),
    "aria-invalid": options["aria-invalid"],
  };
}

// Re-export for convenience
export {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
} from "react-hook-form";
export { zodResolver } from "@hookform/resolvers/zod";

export * from "./tan-form";
