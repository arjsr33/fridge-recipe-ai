import { z } from "zod";
import type { Cuisine } from "@/lib/cuisines";
import {
  getProviderTimeoutMs,
  getRecipeCacheTtlMs,
  getSpoonacularConfig,
} from "@/lib/providers/providerConfig";
import {
  normalizeProviderError,
  ProviderError,
} from "@/lib/providers/providerErrors";
import { makeRecipeReliable } from "@/lib/recipeReliability";
import type { Ingredient, Recipe } from "@/lib/types";

const spoonacularIngredientSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

const spoonacularRecipeSchema = z.object({
  id: z.union([z.number(), z.string().max(100)]),
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(10_000).optional().default(""),
  servings: z.number().nonnegative().max(100).nullable().optional(),
  readyInMinutes: z.number().nonnegative().max(10_000).nullable().optional(),
  preparationMinutes: z
    .number()
    .nonnegative()
    .max(10_000)
    .nullable()
    .optional(),
  cookingMinutes: z.number().nonnegative().max(10_000).nullable().optional(),
  usedIngredients: z
    .array(spoonacularIngredientSchema)
    .max(100)
    .optional()
    .default([]),
  missedIngredients: z
    .array(spoonacularIngredientSchema)
    .max(100)
    .optional()
    .default([]),
  analyzedInstructions: z
    .array(
      z.object({
        name: z.string().max(200).optional().default(""),
        steps: z
          .array(
            z.object({
              number: z.number().nonnegative(),
              step: z.string().trim().min(1).max(2_000),
            }),
          )
          .max(100),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

const spoonacularResponseSchema = z.object({
  results: z.array(spoonacularRecipeSchema).max(50),
});

type CachedRecipes = {
  expiresAt: number;
  recipes: Recipe[];
};

const recipeCache = new Map<string, CachedRecipes>();
const MAX_RECIPE_CACHE_ENTRIES = 250;

function pruneRecipeCache(now: number) {
  recipeCache.forEach((cachedResult, key) => {
    if (cachedResult.expiresAt <= now) {
      recipeCache.delete(key);
    }
  });

  while (recipeCache.size >= MAX_RECIPE_CACHE_ENTRIES) {
    const oldestKey = recipeCache.keys().next().value;

    if (typeof oldestKey !== "string") {
      break;
    }

    recipeCache.delete(oldestKey);
  }
}

function normalizeIngredient(name: string) {
  return name.trim().toLocaleLowerCase();
}

function stripHtml(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

function createCacheKey(
  ingredients: Ingredient[],
  cuisine: Cuisine,
  resultCount: number,
) {
  return [
    cuisine,
    resultCount,
    ...ingredients.map((ingredient) => normalizeIngredient(ingredient.name)).sort(),
  ].join("|");
}

function mapSpoonacularRecipe(
  recipe: z.infer<typeof spoonacularRecipeSchema>,
  cuisine: Cuisine,
) {
  const readyInMinutes = recipe.readyInMinutes ?? 0;
  const prepTimeMinutes =
    recipe.preparationMinutes ??
    Math.max(0, readyInMinutes - (recipe.cookingMinutes ?? readyInMinutes));
  const cookTimeMinutes =
    recipe.cookingMinutes ?? Math.max(readyInMinutes - prepTimeMinutes, 0);

  return {
    id: String(recipe.id),
    title: recipe.title,
    description:
      stripHtml(recipe.summary) ||
      `A ${cuisine.toLocaleLowerCase()} recipe matched to your ingredients.`,
    cuisine,
    matchedIngredients: recipe.usedIngredients.map((ingredient) =>
      normalizeIngredient(ingredient.name),
    ),
    missingIngredients: recipe.missedIngredients.map((ingredient) =>
      normalizeIngredient(ingredient.name),
    ),
    matchPercentage: 0,
    instructions: recipe.analyzedInstructions.flatMap((instructionGroup) =>
      instructionGroup.steps
        .sort((left, right) => left.number - right.number)
        .map((step) => stripHtml(step.step))
        .filter(Boolean),
    ),
    prepTimeMinutes,
    cookTimeMinutes,
    servings: recipe.servings ?? 1,
  } satisfies Recipe;
}

function deduplicateRecipes(recipes: Recipe[]) {
  const uniqueRecipes = new Map<string, Recipe>();

  recipes.forEach((recipe) => {
    if (!uniqueRecipes.has(recipe.id)) {
      uniqueRecipes.set(recipe.id, recipe);
    }
  });

  return Array.from(uniqueRecipes.values());
}

async function searchCuisine(
  ingredients: Ingredient[],
  cuisine: Cuisine,
  resultCount: number,
) {
  const cacheKey = createCacheKey(ingredients, cuisine, resultCount);
  const cachedResult = recipeCache.get(cacheKey);

  if (cachedResult && cachedResult.expiresAt > Date.now()) {
    return cachedResult.recipes;
  }

  const { apiKey, baseUrl } = getSpoonacularConfig();
  const url = new URL("/recipes/complexSearch", baseUrl);
  url.searchParams.set(
    "includeIngredients",
    ingredients.map((ingredient) => ingredient.name).join(","),
  );
  url.searchParams.set("cuisine", cuisine);
  url.searchParams.set("sort", "min-missing-ingredients");
  url.searchParams.set("fillIngredients", "true");
  url.searchParams.set("addRecipeInformation", "true");
  url.searchParams.set("addRecipeInstructions", "true");
  url.searchParams.set("instructionsRequired", "true");
  url.searchParams.set("ignorePantry", "true");
  url.searchParams.set(
    "number",
    String(Math.max(Math.min(resultCount * 3, 8), 5)),
  );

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "x-api-key": apiKey,
    },
    signal: AbortSignal.timeout(getProviderTimeoutMs()),
    cache: "no-store",
  });

  if (!response.ok) {
    const error = new Error(
      `Spoonacular returned ${response.status} ${response.statusText}.`,
    ) as Error & { status: number };
    error.status = response.status;
    throw error;
  }

  const parsedResponse = spoonacularResponseSchema.parse(await response.json());
  const recipes = deduplicateRecipes(
    parsedResponse.results
      .map((recipe) =>
        makeRecipeReliable(
          mapSpoonacularRecipe(recipe, cuisine),
          ingredients,
        ),
      )
      .filter((recipe): recipe is Recipe => recipe !== null),
  )
    .sort(
      (left, right) =>
        right.matchPercentage - left.matchPercentage ||
        left.missingIngredients.length - right.missingIngredients.length ||
        left.cookTimeMinutes - right.cookTimeMinutes,
    )
    .slice(0, resultCount);

  const now = Date.now();

  if (recipeCache.size >= MAX_RECIPE_CACHE_ENTRIES) {
    pruneRecipeCache(now);
  }

  recipeCache.set(cacheKey, {
    expiresAt: now + getRecipeCacheTtlMs(),
    recipes,
  });

  return recipes;
}

export async function getRecipesFromSpoonacular(
  ingredients: Ingredient[],
  cuisines: Cuisine[],
  recipesPerCuisine: number,
): Promise<Recipe[]> {
  const results = await Promise.allSettled(
    cuisines.map((cuisine) =>
      searchCuisine(ingredients, cuisine, recipesPerCuisine),
    ),
  );
  const recipes = results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );

  if (recipes.length > 0) {
    return recipes;
  }

  const firstFailure = results.find(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );

  if (!firstFailure) {
    return [];
  }

  if (
    firstFailure.reason instanceof z.ZodError ||
    firstFailure.reason instanceof SyntaxError
  ) {
    throw new ProviderError({
      provider: "Spoonacular",
      message: "Spoonacular returned an invalid recipe response.",
      publicMessage: "Spoonacular returned recipe data in an unexpected format.",
      statusCode: 502,
      retryable: true,
      cause: firstFailure.reason,
    });
  }

  throw normalizeProviderError("Spoonacular", firstFailure.reason);
}
