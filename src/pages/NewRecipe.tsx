import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { RecipeForm } from "@/components/RecipeForm";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { supabase } from "@/integrations/supabase/client";
import { RecipeInput } from "@/lib/recipes";

const NewRecipe = () => {
  usePageTitle("Add a recipe");
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const createRecipe = useMutation({
    mutationFn: async (recipe: RecipeInput) => {
      const { data, error } = await supabase.from("recipes").insert([recipe]).select().single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["recipe", data.id], data);
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast({ title: "Recipe added", description: data.title });
      navigate(`/recipes/${data.id}`, { replace: true });
    },
    onError: (error) => {
      toast({ title: "The recipe wasn't saved", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Layout hideAdd>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight md:text-5xl">Add a recipe</h1>
      <RecipeForm onSubmit={createRecipe.mutate} isSubmitting={createRecipe.isPending} cancelTo="/" />
    </Layout>
  );
};

export default NewRecipe;
