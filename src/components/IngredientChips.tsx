import type { Ingredient } from "@/lib/types";

type IngredientChipsProps = {
  ingredients: Ingredient[];
};

export function IngredientChips({ ingredients }: IngredientChipsProps) {
  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Detected
          </p>
          <h2
            id="ingredients-heading"
            className="mt-1 text-2xl font-bold text-slate-950"
          >
            Ingredients in your fridge
          </h2>
        </div>
        <p className="text-sm text-slate-500">
          {ingredients.length} ingredients found
        </p>
      </div>
      <ul className="mt-5 flex flex-wrap gap-2.5">
        {ingredients.map((ingredient) => (
          <li
            key={ingredient.name}
            className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 ring-1 ring-inset ring-emerald-200"
            title={`${Math.round(ingredient.confidence * 100)}% confidence`}
          >
            {ingredient.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
