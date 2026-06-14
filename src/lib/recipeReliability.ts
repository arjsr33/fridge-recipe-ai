import type { Ingredient, Recipe } from "@/lib/types";

const PANTRY_INGREDIENTS = [
  "black pepper",
  "cooking oil",
  "cooking spray",
  "cumin",
  "curry powder",
  "dried herbs",
  "garam masala",
  "italian herbs",
  "lemon",
  "lime",
  "oil",
  "olive oil",
  "pepper",
  "salt",
  "seasoning",
  "sesame oil",
  "soy sauce",
  "spice",
  "vegetable oil",
  "water",
];

const IRREGULAR_SINGULARS: Record<string, string> = {
  beans: "bean",
  eggs: "egg",
  leaves: "leaf",
  mushrooms: "mushroom",
  potatoes: "potato",
  tomatoes: "tomato",
  tortillas: "tortilla",
};

function singularizeWord(word: string) {
  if (IRREGULAR_SINGULARS[word]) {
    return IRREGULAR_SINGULARS[word];
  }

  if (word.endsWith("ies") && word.length > 4) {
    return `${word.slice(0, -3)}y`;
  }

  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    return word.slice(0, -1);
  }

  return word;
}

export function normalizeRecipeIngredient(name: string) {
  return name
    .toLocaleLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map(singularizeWord)
    .join(" ");
}

function ingredientNamesMatch(left: string, right: string) {
  const normalizedLeft = normalizeRecipeIngredient(left);
  const normalizedRight = normalizeRecipeIngredient(right);

  return (
    normalizedLeft === normalizedRight ||
    (normalizedLeft.length >= 4 &&
      normalizedRight.length >= 4 &&
      (normalizedLeft.includes(normalizedRight) ||
        normalizedRight.includes(normalizedLeft)))
  );
}

function isPantryIngredient(name: string) {
  const normalizedName = normalizeRecipeIngredient(name);

  return PANTRY_INGREDIENTS.some(
    (pantryIngredient) =>
      normalizedName === normalizeRecipeIngredient(pantryIngredient),
  );
}

function uniqueNames(names: string[]) {
  const unique = new Map<string, string>();

  names.forEach((name) => {
    const normalizedName = normalizeRecipeIngredient(name);

    if (normalizedName && !unique.has(normalizedName)) {
      unique.set(normalizedName, name.trim());
    }
  });

  return Array.from(unique.values());
}

export function makeRecipeReliable(
  recipe: Recipe,
  availableIngredients: Ingredient[],
) {
  const matchedIngredients = uniqueNames(
    recipe.matchedIngredients
      .map((matchedIngredient) =>
        availableIngredients.find((availableIngredient) =>
          ingredientNamesMatch(
            matchedIngredient,
            availableIngredient.name,
          ),
        ),
      )
      .filter(
        (ingredient): ingredient is Ingredient => ingredient !== undefined,
      )
      .map((ingredient) => ingredient.name),
  );
  const missingIngredients = uniqueNames(
    recipe.missingIngredients.filter(
      (missingIngredient) =>
        !isPantryIngredient(missingIngredient) &&
        !availableIngredients.some((availableIngredient) =>
          ingredientNamesMatch(
            missingIngredient,
            availableIngredient.name,
          ),
        ),
    ),
  );
  const requiredIngredientCount =
    matchedIngredients.length + missingIngredients.length;
  const matchPercentage =
    requiredIngredientCount > 0
      ? Math.round(
          (matchedIngredients.length / requiredIngredientCount) * 100,
        )
      : 0;
  const hasEnoughMatches =
    matchedIngredients.length >= 2 ||
    (matchedIngredients.length === 1 && missingIngredients.length === 0);
  const isReliable =
    recipe.instructions.length > 0 &&
    hasEnoughMatches &&
    missingIngredients.length <= 1 &&
    matchPercentage >= 67;

  if (!isReliable) {
    return null;
  }

  return {
    ...recipe,
    matchedIngredients,
    missingIngredients,
    matchPercentage,
  };
}
