"use client";

import { useEffect, useState } from "react";

export type TextSize = "normal" | "large" | "xlarge";

const OPTIONS: { value: TextSize; label: string; sample: string }[] = [
  { value: "normal", label: "Normal text size", sample: "text-base" },
  { value: "large", label: "Large text size", sample: "text-xl" },
  { value: "xlarge", label: "Extra large text size", sample: "text-2xl" },
];

/** Lets anyone make the whole site bigger. Remembered on this device. */
export function TextSizeControl({ initial }: { initial: TextSize }) {
  const [size, setSize] = useState<TextSize>(initial);

  // Apply right away and remember it, so the server draws the same size next visit.
  useEffect(() => {
    document.documentElement.dataset.textSize = size;
    document.cookie = `text-size=${size}; path=/; max-age=31536000; samesite=lax`;
  }, [size]);

  return (
    <div role="group" aria-label="Text size" className="flex items-center gap-2">
      <span className="text-base font-semibold">Text size</span>
      <div className="flex overflow-hidden rounded-lg border-2 border-white">
        {OPTIONS.map((option) => {
          const active = option.value === size;
          return (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              aria-pressed={active}
              onClick={() => setSize(option.value)}
              className={`flex h-12 min-w-12 items-center justify-center px-3 font-bold leading-none ${option.sample} ${
                active ? "bg-white text-blue-900" : "bg-blue-900 text-white hover:bg-blue-800"
              }`}
            >
              A
            </button>
          );
        })}
      </div>
    </div>
  );
}
