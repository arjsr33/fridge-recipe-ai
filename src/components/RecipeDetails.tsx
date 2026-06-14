"use client";

import { useEffect, useId } from "react";
import type { Recipe } from "@/lib/types";

type RecipeDetailsProps = {
  recipe: Recipe;
  onClose: () => void;
};

export function RecipeDetails({ recipe, onClose }: RecipeDetailsProps) {
  const titleId = useId();
  const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-900">
                {recipe.cuisine}
              </span>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                {recipe.matchPercentage}% ingredient match
              </span>
            </div>
            <h2
              id={titleId}
              className="mt-4 text-3xl font-bold tracking-tight text-slate-950"
            >
              {recipe.title}
            </h2>
            <p className="mt-2 leading-7 text-slate-600">
              {recipe.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-700 transition hover:bg-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-200"
            aria-label="Close recipe details"
          >
            ×
          </button>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
          <div>
            <dt className="text-slate-500">Prep</dt>
            <dd className="mt-1 font-bold text-slate-950">
              {recipe.prepTimeMinutes} min
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Total</dt>
            <dd className="mt-1 font-bold text-slate-950">{totalTime} min</dd>
          </div>
          <div>
            <dt className="text-slate-500">Servings</dt>
            <dd className="mt-1 font-bold text-slate-950">
              {recipe.servings}
            </dd>
          </div>
        </dl>

        <div className="mt-8 grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h3 className="text-lg font-bold text-slate-950">
              Ingredients matched
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              These were identified in your fridge or entered as text.
            </p>
            <ul className="mt-4 space-y-2">
              {recipe.matchedIngredients.map((ingredient) => (
                <li
                  key={ingredient}
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900"
                >
                  <span aria-hidden="true">✓</span>
                  {ingredient}
                </li>
              ))}
            </ul>
            {recipe.missingIngredients.length === 1 ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  One extra ingredient
                </p>
                <p className="mt-1 font-semibold text-amber-950">
                  {recipe.missingIngredients[0]}
                </p>
              </div>
            ) : (
              <p className="mt-5 rounded-xl bg-emerald-100 p-3 text-sm font-semibold text-emerald-900">
                No additional main ingredients needed.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Basic salt, pepper, water, or cooking oil may still be used.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-950">
              Cooking instructions
            </h3>
            <ol className="mt-4 space-y-4">
              {recipe.instructions.map((instruction, index) => (
                <li key={`${index}-${instruction}`} className="flex gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="pt-1 text-sm leading-6 text-slate-700">
                    {instruction}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
