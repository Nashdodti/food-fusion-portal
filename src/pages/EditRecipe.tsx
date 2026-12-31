import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { RecipeForm } from "@/components/RecipeForm";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { Recipe, RecipeInput, updateRecipe, useRecipe } from "@/lib/recipes";

const Editor = ({ recipe }: { recipe: Recipe }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const update = useMutation({
    mutationFn: (changes: RecipeInput) => updateRecipe(recipe.id, changes),
    onSuccess: (saved) => {
      queryClient.setQueryData<Recipe[]>(["recipes"], (all) => all?.map((item) => (item.id === saved.id ? saved : item)));
      toast({ title: "Changes saved", description: saved.title });
      navigate(`/recipes/${saved.id}`, { replace: true });
    },
    onError: (error) => {
      toast({ title: "Your changes weren't saved", description: error.message, variant: "destructive" });
    },
  });

  return (
    <>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight md:text-5xl">Edit recipe</h1>
      <RecipeForm
        initialData={recipe}
        onSubmit={update.mutate}
        isSubmitting={update.isPending}
        cancelTo={`/recipes/${recipe.id}`}
      />
    </>
  );
};

const EditRecipe = () => {
  usePageTitle("Edit recipe");
  const { id } = useParams<{ id: string }>();
  const { data: recipe, isLoading, error, refetch } = useRecipe(id);

  return (
    <Layout hideAdd>
      {isLoading ? (
        <div role="status" aria-label="Loading recipe" className="max-w-2xl animate-pulse space-y-6">
          <div className="h-12 w-1/2 rounded bg-muted" />
          <div className="h-12 rounded bg-muted" />
          <div className="h-12 rounded bg-muted" />
        </div>
      ) : recipe ? (
        <Editor key={recipe.id} recipe={recipe} />
      ) : error ? (
        <Message title="This recipe didn't load" dish="curry" action={<Button onClick={() => refetch()}>Try again</Button>}>
          Check your connection and try again.
        </Message>
      ) : (
        <Message title="We can't find that recipe" dish="cake">
          It may have been deleted, or the link may be mistyped.
        </Message>
      )}
    </Layout>
  );
};

export default EditRecipe;
