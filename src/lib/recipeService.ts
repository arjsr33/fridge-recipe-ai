import type { Ingredient, Recipe } from "@/lib/types";

type RecipeTemplate = Omit<Recipe, "cuisine" | "title" | "matchedIngredients"> & {
  title: (cuisine: string) => string;
  candidateIngredients: string[];
};

const MOCK_RECIPE_TEMPLATES: RecipeTemplate[] = [
  {
    id: "garden-skillet",
    title: (cuisine) => `${cuisine} Garden Skillet`,
    description:
      "A quick one-pan meal with eggs, vegetables, and melted cheddar.",
    candidateIngredients: ["Eggs", "Tomatoes", "Spinach", "Cheddar cheese"],
    missingIngredients: ["Olive oil"],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    servings: 2,
  },
  {
    id: "stuffed-peppers",
    title: (cuisine) => `${cuisine} Stuffed Peppers`,
    description:
      "Roasted bell peppers filled with seasoned vegetables and cheese.",
    candidateIngredients: [
      "Bell pepper",
      "Tomatoes",
      "Spinach",
      "Cheddar cheese",
    ],
    missingIngredients: ["Rice"],
    prepTimeMinutes: 15,
    cookTimeMinutes: 30,
    servings: 4,
  },
];

export async function getRecipeRecommendations(
  ingredients: Ingredient[],
  cuisine: string,
): Promise<Recipe[]> {
  const detectedNames = new Set(
    ingredients.map((ingredient) => ingredient.name),
  );

  return MOCK_RECIPE_TEMPLATES.map(
    ({ title, candidateIngredients, ...template }) => ({
      ...template,
      cuisine,
      title: title(cuisine),
      matchedIngredients: candidateIngredients.filter((ingredient) =>
        detectedNames.has(ingredient),
      ),
    }),
  );
}
