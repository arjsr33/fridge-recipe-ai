"use client";

import { FormEvent, useState } from "react";
import { CuisineSelector } from "@/components/CuisineSelector";
import { ErrorMessage } from "@/components/ErrorMessage";
import { ImageUploader } from "@/components/ImageUploader";
import { IngredientInput } from "@/components/IngredientInput";
import { IngredientChips } from "@/components/IngredientChips";
import { LoadingState } from "@/components/LoadingState";
import { RecipeCard } from "@/components/RecipeCard";
import { RecipeDetails } from "@/components/RecipeDetails";
import type { Cuisine } from "@/lib/cuisines";
import type { PublicProviderStatus } from "@/lib/providers/providerConfig";
import type {
  AnalyzeFridgeResponse,
  CuisineMode,
  Recipe,
} from "@/lib/types";

type FridgeRecipeAppProps = {
  providerStatus: PublicProviderStatus;
};

export function FridgeRecipeApp({
  providerStatus,
}: FridgeRecipeAppProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [ingredientText, setIngredientText] = useState("");
  const [cuisine, setCuisine] = useState<Cuisine>("Italian");
  const [cuisineMode, setCuisineMode] = useState<CuisineMode>("selected");
  const [result, setResult] = useState<AnalyzeFridgeResponse | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const hasTextIngredients = ingredientText
    .split(/[,;\n]/)
    .some((ingredient) => ingredient.trim().length > 0);
  const canAnalyze = files.length > 0 || hasTextIngredients;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canAnalyze) {
      setError("Upload a fridge photo or add ingredients as text.");
      return;
    }

    setError("");
    setResult(null);
    setSelectedRecipe(null);
    setIsLoading(true);

    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    formData.append("ingredients", ingredientText);
    formData.append("cuisine", cuisine);
    formData.append("cuisineMode", cuisineMode);

    try {
      const response = await fetch("/api/analyze-fridge", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as
        | AnalyzeFridgeResponse
        | { error?: string };

      if (!response.ok) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "The fridge analysis could not be completed.",
        );
      }

      setResult(data as AnalyzeFridgeResponse);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong while analyzing your fridge.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#d1fae5_0,_#f8fafc_38%,_#f8fafc_100%)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <a href="#" className="flex items-center gap-3 font-bold text-slate-950">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-lg shadow-emerald-700/20">
            FR
          </span>
          <span>Fridge Recipe AI</span>
        </a>
        <span
          className={`rounded-full border bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-wide backdrop-blur ${
            providerStatus.mode === "live"
              ? "border-sky-200 text-sky-800"
              : providerStatus.mode === "mixed"
                ? "border-amber-200 text-amber-800"
                : "border-emerald-200 text-emerald-800"
          }`}
          title={providerStatus.description}
        >
          {providerStatus.label}
        </span>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8 sm:pt-14">
        <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-emerald-700">
              Less waste, more dinner
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-[-0.045em] text-slate-950 sm:text-6xl sm:leading-[1.05]">
              See your fridge in a whole new recipe.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Upload photos or type the ingredients you already know, then
              explore one cuisine or compare ideas across all cuisines.
            </p>
            <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 text-sm">
              {[
                ["01", "Add ingredients"],
                ["02", "Choose a view"],
                ["03", "Get recipes"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-xl border border-white/80 bg-white/70 p-3 shadow-sm backdrop-blur"
                >
                  <span className="font-bold text-emerald-700">{number}</span>
                  <p className="mt-1 font-medium text-slate-700">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-white bg-white/90 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur sm:p-7"
          >
            <ImageUploader
              files={files}
              onChange={(nextFiles) => {
                setFiles(nextFiles);
                setError("");
              }}
              disabled={isLoading}
            />
            {providerStatus.mode !== "mock" ? (
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Live image analysis sends selected photos to the configured AI
                provider. This app does not persist uploads; provider data
                handling is governed by that provider&apos;s terms.
              </p>
            ) : null}
            <div className="my-6 h-px bg-slate-100" />
            <IngredientInput
              value={ingredientText}
              onChange={(value) => {
                setIngredientText(value);
                setError("");
              }}
              disabled={isLoading}
            />
            <div className="my-6 h-px bg-slate-100" />
            <CuisineSelector
              value={cuisine}
              onChange={setCuisine}
              mode={cuisineMode}
              onModeChange={setCuisineMode}
              disabled={isLoading}
            />

            <div className="mt-6">
              {isLoading ? (
                <LoadingState />
              ) : (
                <button
                  type="submit"
                  disabled={!canAnalyze}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-4 font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                >
                  Find recipe ideas
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-5"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 12h14m-5-5 5 5-5 5"
                    />
                  </svg>
                </button>
              )}
            </div>
            {error ? (
              <div className="mt-4">
                <ErrorMessage message={error} />
              </div>
            ) : null}
          </form>
        </section>

        {result ? (
          <section className="mt-16 border-t border-slate-200 pt-12">
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
              <IngredientChips ingredients={result.ingredients} />
            </div>
            <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  Recommended
                </p>
                <h2 className="mt-1 text-3xl font-bold text-slate-950">
                  {result.cuisineMode === "all"
                    ? "Ideas across every cuisine"
                    : `${result.cuisine} recipes to try`}
                </h2>
              </div>
              <p className="text-sm text-slate-500">
                Based on{" "}
                {[
                  result.analyzedImages > 0
                    ? `${result.analyzedImages} ${
                        result.analyzedImages === 1 ? "photo" : "photos"
                      }`
                    : "",
                  result.manualIngredients > 0
                    ? `${result.manualIngredients} text ${
                        result.manualIngredients === 1
                          ? "ingredient"
                          : "ingredients"
                      }`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" and ")}
              </p>
            </div>
            {result.recipes.length > 0 ? (
              <>
                <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">
                  {result.recipeMessage} Recipes must match at least 67% of
                  their main ingredients and may need no more than one extra
                  non-pantry ingredient.
                </p>
                <div
                  className={`mt-6 grid gap-5 ${
                    result.cuisineMode === "all"
                      ? "md:grid-cols-2 xl:grid-cols-3"
                      : "md:grid-cols-2"
                  }`}
                >
                  {result.recipes.map((recipe) => (
                    <RecipeCard
                      key={`${recipe.cuisine}-${recipe.id}`}
                      recipe={recipe}
                      onSelect={setSelectedRecipe}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <h3 className="text-lg font-bold text-amber-950">
                  No reliable recipe found
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-amber-900">
                  {result.recipeMessage} We will not recommend a recipe that
                  requires a long shopping list.{" "}
                  {result.cuisineMode === "all"
                    ? "Add another ingredient and try again."
                    : "Add another ingredient or compare all cuisines and try again."}
                </p>
              </div>
            )}
          </section>
        ) : null}
      </main>
      {selectedRecipe ? (
        <RecipeDetails
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      ) : null}
    </div>
  );
}
