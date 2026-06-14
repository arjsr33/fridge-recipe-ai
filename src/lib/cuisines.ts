export const CUISINES = [
  "Italian",
  "Mexican",
  "Indian",
  "Mediterranean",
  "Japanese",
  "Thai",
  "American",
] as const;

export type Cuisine = (typeof CUISINES)[number];

export function isCuisine(value: string): value is Cuisine {
  return (CUISINES as readonly string[]).includes(value);
}
