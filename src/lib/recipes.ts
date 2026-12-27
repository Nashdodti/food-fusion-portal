import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tables } from "@/integrations/supabase/types";

export type Recipe = Tables<"recipes">;
export type RecipeInput = Omit<Recipe, "id" | "created_at" | "updated_at">;

export const useRecipes = () =>
  useQuery({
    queryKey: ["recipes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data as Recipe[];
    },
  });

/** Resolves to null when no recipe has this id. */
export const useRecipe = (id?: string) =>
  useQuery({
    queryKey: ["recipe", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      // 22P02: the id in the address is not a valid id at all
      if (error?.code === "22P02") return null;
      if (error) throw new Error(error.message);
      return data as Recipe | null;
    },
    enabled: !!id,
  });

export const formatMinutes = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ""}`;
};
