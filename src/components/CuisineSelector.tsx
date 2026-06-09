const CUISINES = [
  "Italian",
  "Mexican",
  "Indian",
  "Mediterranean",
  "Japanese",
  "Thai",
  "American",
];

type CuisineSelectorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function CuisineSelector({
  value,
  onChange,
  disabled = false,
}: CuisineSelectorProps) {
  return (
    <div>
      <label
        htmlFor="cuisine"
        className="text-lg font-semibold text-slate-950"
      >
        Preferred cuisine
      </label>
      <p className="mt-1 text-sm text-slate-500">
        We will shape the mock recommendations around your choice.
      </p>
      <div className="relative mt-3">
        <select
          id="cuisine"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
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
    </div>
  );
}
