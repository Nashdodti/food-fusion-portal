import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { RecipeForm } from "@/components/RecipeForm";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { addRecipe, Recipe } from "@/lib/recipes";

const NewRecipe = () => {
  usePageTitle("Add a recipe");
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const createRecipe = useMutation({
    mutationFn: addRecipe,
    onSuccess: (data) => {
      // Before the list has loaded there is nothing to add to, so load it instead
      queryClient.setQueryData<Recipe[]>(["recipes"], (all) => all && [data, ...all]);
      if (!queryClient.getQueryData(["recipes"])) queryClient.invalidateQueries({ queryKey: ["recipes"] });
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
