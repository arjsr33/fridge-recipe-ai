export type Ingredient = {
  name: string;
  confidence: number;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  cuisine: string;
  matchedIngredients: string[];
  missingIngredients: string[];
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
};

export type AnalyzeFridgeResponse = {
  cuisine: string;
  analyzedImages: number;
  ingredients: Ingredient[];
  recipes: Recipe[];
};
