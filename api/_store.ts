import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { Recipe } from "../src/lib/recipe-schema.js";
import { importRecipes } from "./_import.js";

// All recipes live in one JSON file in the project's private Blob store, newest first
const FILE = "recipes.json";

const read = async () => {
  const file = await get(FILE, { access: "private", useCache: false });
  if (!file?.stream) return null;
  const recipes = (await new Response(file.stream).json()) as Recipe[];
  return { recipes, etag: file.blob.etag };
};

const write = (recipes: Recipe[], etag?: string) =>
  put(FILE, JSON.stringify(recipes), {
    access: "private",
    contentType: "application/json",
    // With an etag: only replace the exact version we read. Without: only create, never replace.
    ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}),
  });

export const listRecipes = async () => {
  const saved = await read();
  if (saved) return saved.recipes;
  const recipes = await importRecipes();
  await write(recipes);
  return recipes;
};

/**
 * Applies a change to the latest list and saves it. If someone else saved in
 * between, it starts again from their version, so no change is lost.
 */
export const changeRecipes = async <T>(change: (recipes: Recipe[]) => { recipes: Recipe[]; result: T }): Promise<T> => {
  for (let attempt = 1; ; attempt++) {
    const saved = await read();
    if (!saved) throw new Error("The recipe file is missing");
    const { recipes, result } = change(saved.recipes);
    if (recipes === saved.recipes) return result;
    try {
      await write(recipes, saved.etag);
      return result;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError) || attempt === 6) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 60 * (1 + Math.random())));
    }
  }
};
