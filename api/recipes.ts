import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { dangerouslyDeleteByTag } from "@vercel/functions";
import { Recipe, recipeSchema } from "../src/lib/recipe-schema.js";
import { createLimiter } from "./_limits.js";
import { changeRecipes, listRecipes } from "./_store.js";

/*
 * GET                     every recipe, open to everyone
 * POST                    adds a recipe, open to everyone
 * POST   ?check-password  tells whether the password is right
 * PUT    ?id=             changes a recipe, open to everyone
 * DELETE ?id=             deletes a recipe, needs the password
 *
 * The password is the RECIPE_PASSWORD environment variable in Vercel.
 */

const CACHE_TAG = "recipes";
const MAX_BODY = 500_000;
const MAX_RECIPES = 3000;

const wrongPasswords = createLimiter(10, 15);
const newRecipes = createLimiter(20, 10);
const edits = createLimiter(30, 10);

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const visitorOf = (request: Request) => request.headers.get("x-real-ip") ?? "unknown";
const paramsOf = (request: Request) => new URL(request.url, "http://localhost").searchParams;
const digest = (text: string) => createHash("sha256").update(text).digest();

const requirePassword = async (request: Request) => {
  const expected = process.env.RECIPE_PASSWORD?.trim() ?? "";
  if (expected.length < 10) {
    throw new HttpError(503, "Deleting is switched off until a password of at least 10 characters is set.");
  }

  const visitor = visitorOf(request);
  if (wrongPasswords.isBlocked(visitor)) {
    throw new HttpError(429, "Too many wrong passwords. Try again in 15 minutes.");
  }

  let given = "";
  try {
    given = decodeURIComponent(request.headers.get("x-recipe-password") ?? "").trim();
  } catch {
    // Badly encoded, so it can't be right
  }
  if (!timingSafeEqual(digest(given), digest(expected))) {
    wrongPasswords.count(visitor);
    await new Promise((resolve) => setTimeout(resolve, 400));
    throw new HttpError(401, "That password isn't right. Try again.");
  }
  wrongPasswords.reset(visitor);
};

const readRecipe = async (request: Request) => {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new HttpError(413, "This recipe is too long.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, "The recipe couldn't be read.");
  }
  const parsed = recipeSchema.safeParse(body);
  if (parsed.success) return parsed.data;
  throw new HttpError(400, parsed.error.issues[0]?.message ?? "Something in the recipe isn't right.");
};

const handle = (action: (request: Request) => Promise<Response>) => async (request: Request) => {
  try {
    return await action(request);
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error(request.method, "/api/recipes failed:", error);
    return json({ error: "Something went wrong on our side. Try again." }, 500);
  }
};

/** Saves a change, then drops the shared copy so everyone sees it at once. */
const save = async <T>(change: Parameters<typeof changeRecipes<T>>[0]) => {
  const result = await changeRecipes(change);
  await dangerouslyDeleteByTag(CACHE_TAG).catch((error) => console.error("Clearing the cache failed:", error));
  return result;
};

export const GET = handle(async () =>
  Response.json(await listRecipes(), {
    headers: {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "public, max-age=600",
      "Vercel-Cache-Tag": CACHE_TAG,
    },
  }),
);

export const POST = handle(async (request) => {
  if (paramsOf(request).has("check-password")) {
    await requirePassword(request);
    return json({ ok: true });
  }

  const visitor = visitorOf(request);
  if (newRecipes.isBlocked(visitor)) throw new HttpError(429, "That's a lot of recipes at once. Try again in 10 minutes.");
  const input = await readRecipe(request);
  newRecipes.count(visitor);

  const now = new Date().toISOString();
  const recipe: Recipe = { ...input, id: randomUUID(), created_at: now, updated_at: now };
  await save((recipes) => {
    if (recipes.length >= MAX_RECIPES) throw new HttpError(409, "The recipe book is full.");
    return { recipes: [recipe, ...recipes], result: null };
  });
  return json(recipe, 201);
});

export const PUT = handle(async (request) => {
  const visitor = visitorOf(request);
  if (edits.isBlocked(visitor)) throw new HttpError(429, "That's a lot of changes at once. Try again in 10 minutes.");
  const id = paramsOf(request).get("id");
  const input = await readRecipe(request);
  edits.count(visitor);
  const recipe = await save((recipes) => {
    const old = recipes.find((item) => item.id === id);
    if (!old) return { recipes, result: null };
    const updated: Recipe = { ...old, ...input, updated_at: new Date().toISOString() };
    return { recipes: recipes.map((item) => (item === old ? updated : item)), result: updated };
  });
  if (!recipe) throw new HttpError(404, "This recipe no longer exists.");
  return json(recipe);
});

export const DELETE = handle(async (request) => {
  await requirePassword(request);
  const id = paramsOf(request).get("id");
  // Already gone counts as deleted
  await save((recipes) => {
    const rest = recipes.filter((item) => item.id !== id);
    return { recipes: rest.length === recipes.length ? recipes : rest, result: null };
  });
  return json({ ok: true });
});
