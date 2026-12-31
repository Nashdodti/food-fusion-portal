import { useQuery } from "@tanstack/react-query";
import type { Recipe, RecipeInput } from "@/lib/recipe-schema";

export type { Recipe, RecipeInput };

const API = "/api/recipes";

/** An error whose message is ready to show to the visitor. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

// Kept in memory only, so closing or reloading the page locks deleting again
let password: string | null = null;

export const isUnlocked = () => password !== null;

const request = async <T>(path: string, options: RequestInit = {}, secret = password): Promise<T> => {
  let response: Response;
  let body: { error?: string } | undefined;
  try {
    response = await fetch(API + path, {
      ...options,
      headers: secret === null ? undefined : { "x-recipe-password": encodeURIComponent(secret) },
    });
    body = await response.json();
  } catch {
    throw new ApiError("Check your connection and try again.");
  }
  if (response.ok) return body as T;
  if (response.status === 401) password = null;
  throw new ApiError(body?.error ?? "Something went wrong. Try again.", response.status);
};

const withId = (id: string) => `?id=${encodeURIComponent(id)}`;

/** Checks the password with the server, then remembers it until the page closes. */
export const unlock = async (attempt: string) => {
  await request("?check-password", { method: "POST" }, attempt);
  password = attempt;
};

export const addRecipe = (recipe: RecipeInput) =>
  request<Recipe>("", { method: "POST", body: JSON.stringify(recipe) }, null);

export const updateRecipe = (id: string, recipe: RecipeInput) =>
  request<Recipe>(withId(id), { method: "PUT", body: JSON.stringify(recipe) }, null);

export const deleteRecipe = (id: string) => request(withId(id), { method: "DELETE" });

const recipesQuery = {
  queryKey: ["recipes"],
  queryFn: () => request<Recipe[]>("", {}, null),
};

export const useRecipes = () => useQuery(recipesQuery);

/** Gives null when no recipe has this id. */
export const useRecipe = (id?: string) =>
  useQuery({
    ...recipesQuery,
    select: (recipes: Recipe[]) => recipes.find((recipe) => recipe.id === id) ?? null,
  });

export const formatMinutes = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ""}`;
};
