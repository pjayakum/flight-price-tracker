"use client";

import { useState } from "react";
import { z } from "zod";
import { AIRPORTS } from "@/shared/airports";
import { addDays } from "@/shared/date-utils";
import { MAX_DAYS_AHEAD, flightSearchQuerySchema } from "@/shared/schemas";
import type { FlightSearchQuery, IsoDate } from "@/shared/types";

interface Props {
  initialValues: FlightSearchQuery;
  /** Passed in from the server so the server and browser agree on "today". */
  today: IsoDate;
  isSearching: boolean;
  onSearch: (query: FlightSearchQuery) => void;
}

type FieldErrors = Partial<Record<keyof FlightSearchQuery, string[]>>;

/**
 * Validates with the same Zod schema the API uses, so the user sees the
 * error right away instead of waiting for a 400. The API still validates
 * again: never trust the browser.
 */
export function SearchForm({ initialValues, today, isSearching, onSearch }: Props) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});

  function update(field: keyof FlightSearchQuery, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function swapAirports() {
    setValues((v) => ({ ...v, origin: v.destination, destination: v.origin }));
    setErrors({});
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = flightSearchQuerySchema.safeParse(values);
    if (!result.success) {
      setErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setErrors({});
    onSearch(result.data);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Search flights"
      className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_auto_1fr_1fr_1fr_auto] md:items-start"
    >
      <AirportSelect label="From" name="origin" value={values.origin} error={errors.origin} onChange={(v) => update("origin", v)} />

      <button
        type="button"
        onClick={swapAirports}
        aria-label="Swap origin and destination"
        className="justify-self-center rounded-full border border-slate-300 px-2.5 py-1.5 text-slate-600 hover:bg-slate-50 md:mt-7"
      >
        ⇄
      </button>

      <AirportSelect label="To" name="destination" value={values.destination} error={errors.destination} onChange={(v) => update("destination", v)} />

      <DateField
        label="Departing from"
        name="departFrom"
        value={values.departFrom}
        // One day of slack, matching the schema: the server's UTC "today"
        // can already be tomorrow for US users in the evening.
        min={addDays(today, -1)}
        max={addDays(today, MAX_DAYS_AHEAD)}
        error={errors.departFrom}
        onChange={(v) => update("departFrom", v)}
      />
      <DateField
        label="Departing until"
        name="departTo"
        value={values.departTo}
        min={values.departFrom || addDays(today, -1)}
        max={addDays(today, MAX_DAYS_AHEAD)}
        error={errors.departTo}
        onChange={(v) => update("departTo", v)}
      />

      <button
        type="submit"
        disabled={isSearching}
        className="rounded-md bg-blue-700 px-5 py-2 font-medium text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70 md:mt-6"
      >
        {isSearching ? "Searching…" : "Search"}
      </button>
    </form>
  );
}

const inputClass = (hasError: boolean) =>
  `w-full rounded-md border bg-white px-3 py-2 ${hasError ? "border-red-500" : "border-slate-300"}`;

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="text-sm text-red-700">
      {messages[0]}
    </p>
  );
}

function AirportSelect(props: {
  label: string;
  name: string;
  value: string;
  error?: string[];
  onChange: (value: string) => void;
}) {
  const errorId = `${props.name}-error`;
  return (
    // The error sits outside the <label> so it isn't read as part of the field's name;
    // aria-describedby links it to the field instead.
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor={props.name} className="font-medium text-slate-700">
        {props.label}
      </label>
      <select
        id={props.name}
        name={props.name}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.error ? errorId : undefined}
        className={inputClass(Boolean(props.error))}
      >
        {AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>
            {a.code} · {a.city}
          </option>
        ))}
      </select>
      <FieldError id={errorId} messages={props.error} />
    </div>
  );
}

function DateField(props: {
  label: string;
  name: string;
  value: string;
  min: string;
  max: string;
  error?: string[];
  onChange: (value: string) => void;
}) {
  const errorId = `${props.name}-error`;
  return (
    // The error sits outside the <label> so it isn't read as part of the field's name;
    // aria-describedby links it to the field instead.
    <div className="flex flex-col gap-1 text-sm">
      <label htmlFor={props.name} className="font-medium text-slate-700">
        {props.label}
      </label>
      <input
        type="date"
        id={props.name}
        name={props.name}
        value={props.value}
        min={props.min}
        max={props.max}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.error ? errorId : undefined}
        className={inputClass(Boolean(props.error))}
      />
      <FieldError id={errorId} messages={props.error} />
    </div>
  );
}
