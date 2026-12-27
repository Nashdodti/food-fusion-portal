import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { RecipeForm } from "@/components/RecipeForm";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { supabase } from "@/integrations/supabase/client";
import { RecipeInput, useRecipe } from "@/lib/recipes";

const EditRecipe = () => {
  usePageTitle("Edit recipe");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: recipe, isLoading, error, refetch } = useRecipe(id);

  const updateRecipe = useMutation({
    mutationFn: async (changes: RecipeInput) => {
      const { data, error } = await supabase
        .from("recipes")
        .update({ ...changes, updated_at: new Date().toISOString() })
        .eq("id", id!)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["recipe", id], data);
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast({ title: "Changes saved", description: data.title });
      navigate(`/recipes/${data.id}`, { replace: true });
    },
    onError: (error) => {
      toast({ title: "Your changes weren't saved", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Layout hideAdd>
      {isLoading ? (
        <div role="status" aria-label="Loading recipe" className="max-w-2xl animate-pulse space-y-6">
          <div className="h-12 w-1/2 rounded bg-muted" />
          <div className="h-12 rounded bg-muted" />
          <div className="h-12 rounded bg-muted" />
        </div>
      ) : error ? (
        <Message title="This recipe didn't load" dish="curry" action={<Button onClick={() => refetch()}>Try again</Button>}>
          Check your connection and try again.
        </Message>
      ) : !recipe ? (
        <Message title="We can't find that recipe" dish="cake">
          It may have been deleted, or the link may be mistyped.
        </Message>
      ) : (
        <>
          <h1 className="mb-8 text-4xl font-extrabold tracking-tight md:text-5xl">Edit recipe</h1>
          <RecipeForm
            initialData={recipe}
            onSubmit={updateRecipe.mutate}
            isSubmitting={updateRecipe.isPending}
            cancelTo={`/recipes/${recipe.id}`}
          />
        </>
      )}
    </Layout>
  );
};

export default EditRecipe;
