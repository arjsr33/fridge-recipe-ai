import { CUISINES, type Cuisine } from "@/lib/cuisines";
import type { CuisineMode } from "@/lib/types";

type CuisineSelectorProps = {
  value: Cuisine;
  onChange: (value: Cuisine) => void;
  mode: CuisineMode;
  onModeChange: (mode: CuisineMode) => void;
  disabled?: boolean;
};

export function CuisineSelector({
  value,
  onChange,
  mode,
  onModeChange,
  disabled = false,
}: CuisineSelectorProps) {
  return (
    <fieldset>
      <legend className="text-lg font-semibold text-slate-950">
        Recipe view
      </legend>
      <p className="mt-1 text-sm text-slate-500">
        Focus on one cuisine or compare the best option from every cuisine.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={mode === "selected"}
          onClick={() => onModeChange("selected")}
          className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
            mode === "selected"
              ? "bg-white text-emerald-800 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          } disabled:cursor-not-allowed`}
        >
          One cuisine
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={mode === "all"}
          onClick={() => onModeChange("all")}
          className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
            mode === "all"
              ? "bg-white text-emerald-800 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          } disabled:cursor-not-allowed`}
        >
          All cuisines
        </button>
      </div>

      {mode === "selected" ? (
        <div className="relative mt-3">
          <label htmlFor="cuisine" className="sr-only">
            Preferred cuisine
          </label>
          <select
            id="cuisine"
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value as Cuisine)}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3.5 pr-11 text-base font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            {CUISINES.map((cuisine) => (
              <option key={cuisine} value={cuisine}>
                {cuisine}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-slate-500"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m7 9.5 5 5 5-5"
            />
          </svg>
        </div>
      ) : (
        <p className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          Results will show Italian, Mexican, Indian, Mediterranean, Japanese,
          Thai, and American options together.
        </p>
      )}
    </fieldset>
  );
}
