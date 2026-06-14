import type { Recipe } from "@/lib/types";

type RecipeCardProps = {
  recipe: Recipe;
  onSelect: (recipe: Recipe) => void;
};

export function RecipeCard({ recipe, onSelect }: RecipeCardProps) {
  const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

  return (
    <button
      type="button"
      onClick={() => onSelect(recipe)}
      className="group flex h-full w-full flex-col rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-200"
      aria-label={`View full recipe for ${recipe.title}`}
    >
      <div className="flex w-full items-start justify-between gap-4">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">
          {recipe.cuisine}
        </span>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
          {recipe.matchPercentage}% matched
        </span>
      </div>
      <h3 className="mt-5 text-xl font-bold text-slate-950">{recipe.title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {recipe.description}
      </p>
      <dl className="mt-5 grid w-full grid-cols-2 gap-3 border-y border-slate-100 py-4 text-sm">
        <div>
          <dt className="text-slate-500">Total time</dt>
          <dd className="mt-1 font-semibold text-slate-900">{totalTime} min</dd>
        </div>
        <div>
          <dt className="text-slate-500">Servings</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {recipe.servings}
          </dd>
        </div>
      </dl>
      <div className="mt-4 w-full">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Matched from your ingredients
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {recipe.matchedIngredients.map((ingredient) => (
            <span
              key={ingredient}
              className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
            >
              {ingredient}
            </span>
          ))}
        </div>
      </div>
      {recipe.missingIngredients.length === 1 ? (
        <p className="mt-4 w-full text-sm text-slate-600">
          <span className="font-semibold text-slate-900">One extra needed:</span>{" "}
          {recipe.missingIngredients[0]}
        </p>
      ) : null}
      <span className="mt-5 inline-flex items-center gap-2 font-bold text-emerald-700 group-hover:text-emerald-800">
        View full recipe
        <span aria-hidden="true">→</span>
      </span>
    </button>
  );
}
