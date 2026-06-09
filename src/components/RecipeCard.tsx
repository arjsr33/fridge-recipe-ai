import type { Recipe } from "@/lib/types";

type RecipeCardProps = {
  recipe: Recipe;
};

export function RecipeCard({ recipe }: RecipeCardProps) {
  const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">
          {recipe.cuisine}
        </span>
        <span className="text-sm font-medium text-slate-500">
          {totalTime} min
        </span>
      </div>
      <h3 className="mt-5 text-xl font-bold text-slate-950">{recipe.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">
        {recipe.description}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-3 border-y border-slate-100 py-4 text-sm">
        <div>
          <dt className="text-slate-500">Servings</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {recipe.servings}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Ingredients matched</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {recipe.matchedIngredients.length}
          </dd>
        </div>
      </dl>
      <div className="mt-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
          You may also need
        </p>
        <p className="mt-1 text-sm font-medium text-slate-800">
          {recipe.missingIngredients.join(", ")}
        </p>
      </div>
    </article>
  );
}
