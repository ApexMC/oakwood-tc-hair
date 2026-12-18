"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { createRequest, type BookingField, type BookingResult } from "@/app/actions";
import { limits } from "@/lib/config";
import { repeatLabel } from "@/lib/recurrence";
import type { WeekOption } from "@/lib/weeks";

const FIELD_ORDER: BookingField[] = ["residentName", "services", "hall", "weekStart", "repeatWeeks", "notes"];

export function BookingForm({
  services,
  weeks,
  repeatOptions,
}: {
  services: string[];
  weeks: WeekOption[];
  repeatOptions: number[];
}) {
  const [result, setResult] = useState<BookingResult>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = result?.errors ?? {};

  // After a failed send, move the cursor to the first thing that needs fixing.
  useEffect(() => {
    if (!result?.errors) return;
    const first = FIELD_ORDER.find((field) => result.errors[field]);
    const target = first ? formRef.current?.querySelector<HTMLElement>(`[data-focus="${first}"]`) : null;
    (target ?? document.getElementById("form-problem"))?.focus();
  }, [result]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Sent by hand (not with <form action>) so typed answers stay put if
    // something needs fixing. A successful send moves to the thank-you page.
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      setResult((await createRequest(data)) ?? null);
    });
  }

  // Once someone changes an answer, stop showing that answer's old error.
  function clearError(field: string) {
    if (!result?.errors || !(field in result.errors)) return;
    const rest = { ...result.errors };
    delete rest[field as BookingField];
    delete rest.form;
    setResult(Object.keys(rest).length > 0 ? { errors: rest } : null);
  }

  const problemCount = Object.keys(errors).length;

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={(event) => clearError((event.target as unknown as HTMLInputElement).name)}
      noValidate
      className="mt-8 space-y-6"
    >
      {problemCount > 0 && (
        <div
          id="form-problem"
          tabIndex={-1}
          role="alert"
          className="rounded-xl border-4 border-red-700 bg-red-50 p-5 text-xl font-bold text-red-800"
        >
          <span aria-hidden="true">⚠ </span>
          {errors.form ?? "Almost there. Please fix the parts marked in red."}
        </div>
      )}

      <Question number={1} title="Resident's name" htmlFor="residentName" hint="First and last name" error={errors.residentName}>
        <input
          id="residentName"
          name="residentName"
          data-focus="residentName"
          maxLength={limits.residentName}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={errors.residentName ? true : undefined}
          aria-describedby="residentName-hint residentName-error"
          className={inputClass(errors.residentName)}
        />
      </Question>

      <Question number={2} title="Which service?" hint="Pick one or more" error={errors.services} group="services">
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((service, index) => (
            <Choice key={service} type="checkbox" name="services" value={service} focusKey={index === 0 ? "services" : undefined}>
              {service}
            </Choice>
          ))}
        </div>
      </Question>

      <Question number={3} title="Hall" htmlFor="hall" hint="Where the resident lives. For example: 3, or East" error={errors.hall}>
        <input
          id="hall"
          name="hall"
          data-focus="hall"
          maxLength={limits.hall}
          autoComplete="off"
          aria-invalid={errors.hall ? true : undefined}
          aria-describedby="hall-hint hall-error"
          className={`${inputClass(errors.hall)} max-w-sm`}
        />
      </Question>

      <Question
        number={4}
        title="Which week?"
        optional
        hint="The stylist visits on some weekdays. Pick a Monday–Friday week, or leave it as “Any week”."
        error={errors.weekStart}
        group="weekStart"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice type="radio" name="weekStart" value="" defaultChecked focusKey="weekStart">
            <span className="block">Any week</span>
            <span className="block font-normal">No preference</span>
          </Choice>
          {weeks.map((week) => (
            <Choice key={week.value} type="radio" name="weekStart" value={week.value}>
              <span className="block">{week.name}</span>
              <span className="block font-normal">{week.range}</span>
            </Choice>
          ))}
        </div>
      </Question>

      <Question
        number={5}
        title="Repeat?"
        optional
        hint="For regular visits. Each time the stylist finishes one, the next one is added by itself."
        error={errors.repeatWeeks}
        group="repeatWeeks"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice type="radio" name="repeatWeeks" value="" defaultChecked focusKey="repeatWeeks">
            <span className="block">Just once</span>
            <span className="block font-normal">Does not repeat</span>
          </Choice>
          {repeatOptions.map((weeks) => (
            <Choice key={weeks} type="radio" name="repeatWeeks" value={String(weeks)}>
              <span className="block">
                <span aria-hidden="true">↻ </span>
                {repeatLabel(weeks)}
              </span>
              {weeks === 4 && <span className="block font-normal">About once a month</span>}
            </Choice>
          ))}
        </div>
      </Question>

      <Question
        number={6}
        title="Notes"
        optional
        htmlFor="notes"
        hint="Anything the stylist should know. For example: best time of day, or needs help getting to the salon."
        error={errors.notes}
      >
        <textarea
          id="notes"
          name="notes"
          data-focus="notes"
          rows={4}
          maxLength={limits.notes}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby="notes-hint notes-error"
          className={inputClass(errors.notes)}
        />
      </Question>

      <div className="space-y-4 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="min-h-20 w-full rounded-xl bg-blue-800 px-6 text-3xl font-bold text-white shadow-md hover:bg-blue-900 disabled:bg-gray-500"
        >
          {pending ? "Sending…" : "Send request"}
        </button>
        <Link
          href="/"
          className="flex min-h-16 items-center justify-center rounded-xl border-2 border-gray-600 bg-white px-6 text-xl font-bold hover:bg-gray-100"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

function inputClass(error?: string) {
  return `block w-full rounded-lg border-2 bg-white px-4 py-3 text-xl ${error ? "border-red-700" : "border-gray-600"}`;
}

type QuestionProps = {
  number: number;
  title: string;
  hint?: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
} & ({ htmlFor: string; group?: never } | { group: string; htmlFor?: never });

/** One numbered question in its own card. Text inputs get a <label>, choice lists a <fieldset>. */
function Question({ number, title, hint, optional, error, children, htmlFor, group }: QuestionProps) {
  const id = htmlFor ?? group!;
  const heading = (
    <span className="flex items-center gap-3 text-2xl font-bold">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-900 text-xl text-white"
      >
        {number}
      </span>
      <span>
        {title}
        {optional && <span className="ml-2 text-lg font-semibold text-gray-700">(optional)</span>}
      </span>
    </span>
  );
  const details = (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-lg text-gray-700">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-lg font-bold text-red-700">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}
    </>
  );
  const card = `space-y-3 rounded-2xl border-2 bg-white p-5 shadow-sm sm:p-6 ${error ? "border-red-700" : "border-gray-300"}`;

  if (htmlFor) {
    return (
      <div className={card}>
        <label htmlFor={htmlFor} className="block">
          {heading}
        </label>
        {details}
        {children}
      </div>
    );
  }
  return (
    <fieldset className={card} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}>
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">{heading}</div>
      {details}
      {children}
    </fieldset>
  );
}

/** A big tappable card wrapping a real checkbox or radio button. */
function Choice({
  type,
  name,
  value,
  defaultChecked,
  focusKey,
  children,
}: {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  defaultChecked?: boolean;
  focusKey?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border-2 border-gray-500 bg-white px-4 py-3 text-xl font-bold hover:border-blue-800 hover:bg-blue-50 has-checked:border-blue-800 has-checked:bg-blue-100 has-checked:ring-2 has-checked:ring-blue-800">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        data-focus={focusKey}
        className="size-8 shrink-0 cursor-pointer"
      />
      <span>{children}</span>
    </label>
  );
}
