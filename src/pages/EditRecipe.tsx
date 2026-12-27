import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { PasswordForm } from "@/components/PasswordForm";
import { RecipeForm } from "@/components/RecipeForm";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { isUnlocked, Recipe, RecipeInput, updateRecipe, useRecipe } from "@/lib/recipes";

const Editor = ({ recipe }: { recipe: Recipe }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(isUnlocked);
  // Once shown, the form stays in place behind the password question, so nothing typed is lost
  const [formShown, setFormShown] = useState(unlocked);

  const update = useMutation({
    mutationFn: (changes: RecipeInput) => updateRecipe(recipe.id, changes),
    onSuccess: (saved) => {
      queryClient.setQueryData<Recipe[]>(["recipes"], (all) => all?.map((item) => (item.id === saved.id ? saved : item)));
      toast({ title: "Changes saved", description: saved.title });
      navigate(`/recipes/${saved.id}`, { replace: true });
    },
    onError: (error) => {
      setUnlocked(isUnlocked());
      toast({ title: "Your changes weren't saved", description: error.message, variant: "destructive" });
    },
  });

  return (
    <>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight md:text-5xl">Edit recipe</h1>
      {!unlocked && (
        <div className="max-w-md">
          <p className="mb-5 text-lg leading-relaxed text-muted-foreground">
            {formShown ? "Enter the password again to carry on. Your changes are still here." : `Enter the password to change "${recipe.title}".`}
          </p>
          <PasswordForm
            submitLabel="Continue"
            onUnlock={() => {
              setUnlocked(true);
              setFormShown(true);
            }}
          >
            <Button asChild variant="ghost" className="h-11 px-5">
              <Link to={`/recipes/${recipe.id}`}>Cancel</Link>
            </Button>
          </PasswordForm>
        </div>
      )}
      {formShown && (
        <div hidden={!unlocked}>
          <RecipeForm
            initialData={recipe}
            onSubmit={update.mutate}
            isSubmitting={update.isPending}
            cancelTo={`/recipes/${recipe.id}`}
          />
        </div>
      )}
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
