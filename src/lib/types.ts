import type { Cuisine } from "@/lib/cuisines";

export type IngredientSource = "image" | "manual" | "both";

export type Ingredient = {
  name: string;
  confidence: number;
  source: IngredientSource;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  cuisine: Cuisine;
  matchedIngredients: string[];
  missingIngredients: string[];
  matchPercentage: number;
  instructions: string[];
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
};

export type CuisineMode = "selected" | "all";

export type AnalyzeFridgeResponse = {
  cuisine: Cuisine;
  cuisineMode: CuisineMode;
  analyzedImages: number;
  manualIngredients: number;
  ingredients: Ingredient[];
  recipes: Recipe[];
  recipeMessage: string;
};
