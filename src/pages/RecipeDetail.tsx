import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { RecipeImage } from "@/components/RecipeImage";
import { toast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/use-page-title";
import { supabase } from "@/integrations/supabase/client";
import { formatMinutes, Recipe, useRecipe } from "@/lib/recipes";
import { scaleIngredient } from "@/lib/scale-ingredient";
import { cn } from "@/lib/utils";

const DeleteRecipe = ({ recipe }: { recipe: Recipe }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const deleteRecipe = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("recipes").delete().eq("id", recipe.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.setQueryData<Recipe[]>(["recipes"], (all) => all?.filter(({ id }) => id !== recipe.id));
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast({ title: "Recipe deleted", description: recipe.title });
      navigate("/", { replace: true });
      queryClient.removeQueries({ queryKey: ["recipe", recipe.id] });
    },
    onError: (error) => {
      toast({ title: "The recipe wasn't deleted", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    // A guard against accidental taps only: anyone can read this in the page's code
    const correctPassword = "9090";
    if (password === correctPassword) deleteRecipe.mutate();
    else setPasswordError("That password isn't right. Try again.");
  };

  return (
    <>
      <Button
        variant="ghost"
        className="h-11 rounded-full px-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => {
          setPassword("");
          setPasswordError("");
          setOpen(true);
        }}
      >
        <Trash2 /> Delete
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] rounded-2xl">
          <form onSubmit={handleSubmit}>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-2xl">Delete this recipe?</AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                "{recipe.title}" will be gone for good. Enter the password to delete it.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="my-5 space-y-2">
              <Label htmlFor="delete-password">Password</Label>
              <Input
                id="delete-password"
                type="password"
                autoComplete="off"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setPasswordError("");
                }}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? "delete-password-error" : undefined}
                className={cn("h-11", passwordError && "border-destructive")}
              />
              {passwordError && (
                <p id="delete-password-error" role="alert" className="text-sm text-destructive">
                  {passwordError}
                </p>
              )}
            </div>
            <AlertDialogFooter className="gap-2 sm:gap-0">
              <AlertDialogCancel className="h-11">Keep it</AlertDialogCancel>
              <Button type="submit" variant="destructive" className="h-11" disabled={deleteRecipe.isPending}>
                {deleteRecipe.isPending ? "Deleting..." : "Delete recipe"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

const toggle = (list: number[], index: number) =>
  list.includes(index) ? list.filter((item) => item !== index) : [...list, index];

const RecipeView = ({ recipe }: { recipe: Recipe }) => {
  const [servings, setServings] = useState(recipe.servings);
  const [ticked, setTicked] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const factor = recipe.servings > 0 ? servings / recipe.servings : 1;

  const times = [
    ["Prep", recipe.prep_time],
    ["Cook", recipe.cook_time],
    ["Total", recipe.prep_time + recipe.cook_time],
  ] as const;

  return (
    <article>
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="aspect-[4/3] overflow-hidden rounded-3xl lg:order-2">
          <RecipeImage title={recipe.title} category={recipe.category} src={recipe.image_url} eager />
        </div>
        <div>
          {recipe.category && (
            <Link
              to={`/?category=${encodeURIComponent(recipe.category)}`}
              className="inline-flex rounded-full bg-butter px-4 py-1.5 font-medium underline-offset-4 hover:underline"
            >
              {recipe.category}
            </Link>
          )}
          <h1 className="mt-4 break-words text-4xl font-extrabold leading-[1.05] tracking-tight md:text-5xl lg:text-6xl">
            {recipe.title}
          </h1>
          {recipe.description && (
            <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted-foreground">{recipe.description}</p>
          )}
          <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
            {times.map(([label, minutes]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-display text-2xl font-bold">{formatMinutes(minutes)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-14">
        <section aria-labelledby="ingredients" className="self-start rounded-3xl bg-primary p-6 text-primary-foreground md:p-8 lg:sticky lg:top-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="ingredients" className="text-3xl font-bold">
              Ingredients
            </h2>
            <div role="group" aria-label="Servings" className="flex items-center gap-1 rounded-full bg-white/15 p-1">
              <button
                type="button"
                aria-label="Fewer servings"
                disabled={servings <= 1}
                onClick={() => setServings(servings - 1)}
                className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[4.5rem] text-center font-medium" aria-live="polite">
                Serves {servings}
              </span>
              <button
                type="button"
                aria-label="More servings"
                disabled={servings >= 99}
                onClick={() => setServings(servings + 1)}
                className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-butter disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-white/15">
            {recipe.ingredients.map((ingredient, index) => (
              <li key={index}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-lg leading-snug">
                  <input
                    type="checkbox"
                    checked={ticked.includes(index)}
                    onChange={() => setTicked(toggle(ticked, index))}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-2 border-white/60 text-transparent peer-checked:border-butter peer-checked:bg-butter peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-butter peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-primary"
                  >
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 break-words peer-checked:line-through peer-checked:opacity-60">
                    {scaleIngredient(ingredient, factor)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {factor !== 1 && (
            <p className="mt-4 text-sm leading-relaxed opacity-85">
              Scaled from {recipe.servings}. Cooking times, and amounts mentioned in the method, stay as written.
            </p>
          )}
        </section>

        <section aria-labelledby="method">
          <h2 id="method" className="text-3xl font-bold">
            Method
          </h2>
          <p className="mt-1 text-muted-foreground">Tap a step when it's done.</p>
          <ol className="mt-5 space-y-2">
            {recipe.instructions.map((instruction, index) => {
              const isDone = done.includes(index);
              return (
                <li key={index}>
                  <button
                    type="button"
                    aria-pressed={isDone}
                    onClick={() => setDone(toggle(done, index))}
                    className="-mx-3 flex w-[calc(100%+1.5rem)] items-start gap-4 rounded-2xl p-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:gap-5"
                  >
                    <span
                      className={cn(
                        "grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold transition-colors",
                        isDone ? "bg-basil text-white" : "bg-tomato text-white",
                      )}
                    >
                      {isDone ? <Check className="h-5 w-5" strokeWidth={3} aria-label="Done" /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 max-w-prose whitespace-pre-line break-words pt-1 text-lg leading-relaxed transition-opacity",
                        isDone && "opacity-50",
                      )}
                    >
                      {instruction}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </article>
  );
};

const RecipeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { state } = useLocation();
  const { data: recipe, isLoading, error, refetch } = useRecipe(id);
  usePageTitle(recipe?.title ?? (isLoading ? undefined : "Recipe not found"));

  return (
    <Layout>
      <div className="-mt-3 mb-6 flex flex-wrap items-center justify-between gap-2 md:-mt-6">
        <Button variant="ghost" asChild className="-ml-4 h-11 rounded-full px-4">
          <Link to={`/${state?.from ?? ""}`}>
            <ArrowLeft /> All recipes
          </Link>
        </Button>
        {recipe && (
          <div className="-mr-4 flex">
            <Button variant="ghost" asChild className="h-11 rounded-full px-4">
              <Link to={`/recipes/edit/${recipe.id}`}>
                <Pencil /> Edit
              </Link>
            </Button>
            <DeleteRecipe recipe={recipe} />
          </div>
        )}
      </div>

      {isLoading ? (
        <div role="status" aria-label="Loading recipe" className="grid animate-pulse items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="aspect-[4/3] rounded-3xl bg-muted lg:order-2" />
          <div className="space-y-5">
            <div className="h-14 w-4/5 rounded bg-muted" />
            <div className="h-5 w-full rounded bg-muted" />
            <div className="h-5 w-2/3 rounded bg-muted" />
          </div>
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
        <RecipeView key={`${recipe.id}-${recipe.updated_at}`} recipe={recipe} />
      )}
    </Layout>
  );
};

export default RecipeDetail;
