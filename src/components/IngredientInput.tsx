type IngredientInputProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function IngredientInput({
  value,
  onChange,
  disabled = false,
}: IngredientInputProps) {
  return (
    <div>
      <label
        htmlFor="ingredients"
        className="text-lg font-semibold text-slate-950"
      >
        Add ingredients as text
      </label>
      <p className="mt-1 text-sm leading-6 text-slate-500">
        Use this instead of photos, or add items the image analysis may miss.
        Separate ingredients with commas or new lines.
      </p>
      <textarea
        id="ingredients"
        value={value}
        disabled={disabled}
        rows={4}
        maxLength={1000}
        onChange={(event) => onChange(event.target.value)}
        placeholder={"Eggs, rice, tomatoes\nSpinach"}
        className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50"
      />
      <p className="mt-2 text-xs text-slate-500">
        Up to 30 ingredients. Images are optional.
      </p>
    </div>
  );
}
