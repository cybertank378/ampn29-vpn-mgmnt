"use client";

import type { SelectHTMLAttributes } from "react";

export interface DropdownOption {
  readonly value: string;
  readonly label: string;
}

export interface DropdownFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> {
  readonly label: string;
  readonly options: readonly DropdownOption[];
  readonly error?: string;
}

export function DropdownField({
  label,
  id,
  options,
  error,
  ...rest
}: DropdownFieldProps) {
  const selectId = id ?? rest.name;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={selectId}
        className="block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <select
        id={selectId}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-teal-100"
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
