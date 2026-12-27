// Shared by the recipe form and the server (api/recipes.ts), so both apply the same rules
import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .nullish()
    .transform((text) => text || null);

const wholeNumber = (min: number, message: string) =>
  z.coerce.number("Enter a number").int("Use a whole number").min(min, message).max(100_000, "That number is too big");

/** The single-value fields of a recipe, as the form shows them. */
export const recipeFieldsSchema = z.object({
  title: z.string().trim().min(1, "Give the recipe a name").max(200, "Keep this under 200 characters"),
  description: optionalText(1000),
  category: optionalText(60),
  prep_time: wholeNumber(1, "Must be at least 1 minute"),
  cook_time: wholeNumber(0, "Can't be below 0"),
  servings: wholeNumber(1, "Must serve at least 1"),
  image_url: z
    .string()
    .trim()
    .max(2000, "That link is too long")
    .refine((url) => !url || /^(https?:\/\/|\/)/i.test(url), "Use a full link that starts with https://")
    .nullish()
    .transform((url) => url || null),
});

const lines = (name: string, max: number) =>
  z
    .array(z.string().trim().min(1).max(max, `Each ${name} must be under ${max} characters`))
    .min(1, `Add at least one ${name}`)
    .max(200, `That's more than 200 ${name}s`);

export const recipeSchema = recipeFieldsSchema.extend({
  ingredients: lines("ingredient", 500),
  instructions: lines("step", 5000),
});

export type RecipeInput = z.output<typeof recipeSchema>;

export interface Recipe extends RecipeInput {
  id: string;
  created_at: string;
  updated_at: string;
}
