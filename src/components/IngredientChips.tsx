import type { Ingredient } from "@/lib/types";

type IngredientChipsProps = {
  ingredients: Ingredient[];
};

export function IngredientChips({ ingredients }: IngredientChipsProps) {
  function getIngredientTitle(ingredient: Ingredient) {
    if (ingredient.source === "manual") {
      return "Added as text";
    }

    if (ingredient.source === "both") {
      return "Found in an image and added as text";
    }

    return `${Math.round(ingredient.confidence * 100)}% image confidence`;
  }

  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Ready to match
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
            className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-inset ${
              ingredient.source === "manual"
                ? "bg-sky-50 text-sky-900 ring-sky-200"
                : ingredient.source === "both"
                  ? "bg-violet-50 text-violet-900 ring-violet-200"
                  : "bg-emerald-50 text-emerald-900 ring-emerald-200"
            }`}
            title={getIngredientTitle(ingredient)}
          >
            {ingredient.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
