import type { Recipe } from "../src/lib/recipe-schema.js";

// One-time copy of the recipes from the old Lovable database. Removed once it has run.
// The key is the public, read-by-anyone key that the old site already sent to browsers.
const URL = "https://vlgzdetfpceppyprzidb.supabase.co/rest/v1/recipes?select=*&order=created_at.desc";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsZ3pkZXRmcGNlcHB5cHJ6aWRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzNDk3NjcsImV4cCI6MjA4OTkyNTc2N30.bYzYd3iOWuPlIOkg6q95vJcCl40LWP-n973Y50V985w";

export const importRecipes = async () => {
  const response = await fetch(URL, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Prefer: "count=exact" } });
  if (!response.ok) throw new Error(`Import failed: ${response.status} ${await response.text()}`);
  const recipes = (await response.json()) as Recipe[];
  const total = Number(response.headers.get("content-range")?.split("/")[1]);
  if (recipes.length !== total) throw new Error(`Import incomplete: ${recipes.length} of ${total}`);
  console.log(`Imported ${recipes.length} recipes`);
  return recipes;
};
