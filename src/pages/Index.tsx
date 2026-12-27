import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { Plate } from "@/components/DishArt";
import { RecipeCard } from "@/components/RecipeCard";
import { usePageTitle } from "@/hooks/use-page-title";
import { Recipe, useRecipes } from "@/lib/recipes";
import { cn } from "@/lib/utils";

const SORTS: Record<string, { label: string; compare?: (a: Recipe, b: Recipe) => number }> = {
  newest: { label: "Newest first" },
  quickest: { label: "Quickest first", compare: (a, b) => a.prep_time + a.cook_time - (b.prep_time + b.cook_time) },
  name: { label: "A to Z", compare: (a, b) => a.title.localeCompare(b.title) },
};

const same = (a: string | null, b: string) => a?.trim().toLowerCase() === b.toLowerCase();

const Index = () => {
  usePageTitle();
  // Filters live in the address, so Back and shared links keep them
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "newest";
  const { data: recipes, isLoading, error, refetch } = useRecipes();

  const setParam = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const categories = useMemo(() => {
    const found = new Map<string, string>();
    recipes?.forEach(({ category }) => {
      const name = category?.trim();
      if (name && !found.has(name.toLowerCase())) found.set(name.toLowerCase(), name);
    });
    return [...found.values()].sort((a, b) => a.localeCompare(b));
  }, [recipes]);

  const visible = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (recipes ?? []).filter((recipe) => {
      if (category && !same(recipe.category, category)) return false;
      const text = [recipe.title, recipe.description, recipe.category, ...recipe.ingredients].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    });
    const compare = SORTS[sort]?.compare;
    return compare ? matches.sort(compare) : matches;
  }, [recipes, query, category, sort]);

  const hero = (
    <div className="container relative pt-8 md:pb-24 md:pt-16">
      <div className="relative z-10 max-w-xl">
        <h1 className="text-[2.75rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
          What are we cooking today?
        </h1>
        <p className="mt-4 max-w-md text-lg leading-relaxed">
          Search by dish, or by what's already in your kitchen.
        </p>
        <form
          role="search"
          className="relative mt-7 max-w-lg"
          onSubmit={(event) => {
            event.preventDefault();
            document.getElementById("recipes")?.scrollIntoView();
          }}
        >
          <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search recipes"
            placeholder="Try tomato, rice or dessert"
            value={query}
            onChange={(event) => setParam("q", event.target.value)}
            className="h-14 rounded-full border-0 pl-[3.25rem] pr-5 text-foreground shadow-lg focus-visible:ring-butter focus-visible:ring-offset-tomato md:text-base"
          />
        </form>
      </div>
      <div aria-hidden="true" className="pointer-events-none">
        <div className="relative mt-8 h-36 md:hidden">
          <Plate dish="salad" className="absolute -left-14 top-8 w-52" />
          <Plate dish="pasta" className="absolute -right-12 -top-1 w-80" />
        </div>
        <Plate dish="salad" className="absolute -right-8 bottom-[-5rem] hidden lg:right-[27rem] lg:block lg:w-64" />
        <Plate dish="pasta" className="absolute -right-28 top-4 hidden w-[24rem] md:block lg:-right-20 lg:-top-7 lg:w-[34rem]" />
      </div>
    </div>
  );

  return (
    <Layout hero={hero}>
      <div id="recipes" className="scroll-mt-6">
        {!!recipes?.length && (
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div role="group" aria-label="Filter by category" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
              {["", ...categories].map((name) => {
                const active = name ? same(category, name) : !category;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setParam("category", name)}
                    className={cn(
                      "h-11 shrink-0 rounded-full px-5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      active ? "bg-butter text-foreground" : "bg-secondary hover:bg-border",
                    )}
                  >
                    {name || "All"}
                  </button>
                );
              })}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-4">
              <p className="text-muted-foreground" aria-live="polite">
                {visible.length} {visible.length === 1 ? "recipe" : "recipes"}
              </p>
              <Select value={SORTS[sort] ? sort : "newest"} onValueChange={(value) => setParam("sort", value === "newest" ? "" : value)}>
                <SelectTrigger aria-label="Sort recipes" className="h-11 w-44 rounded-full px-5 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SORTS).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-x-7 gap-y-11 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading recipes">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[4/3] rounded-2xl bg-muted" />
                <div className="mt-4 h-6 w-2/3 rounded bg-muted" />
                <div className="mt-3 h-4 w-1/2 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : error && !recipes ? (
          <Message title="The recipes didn't load" dish="curry" action={<Button onClick={() => refetch()}>Try again</Button>}>
            Check your connection and try again.
          </Message>
        ) : !recipes?.length ? (
          <Message
            title="No recipes yet"
            action={
              <Button asChild size="lg">
                <Link to="/recipes/new">Add your first recipe</Link>
              </Button>
            }
          >
            Start with the dish everyone asks you for.
          </Message>
        ) : !visible.length ? (
          <Message
            title="Nothing matches that"
            dish="salad"
            action={
              <Button variant="outline" onClick={() => setParams({}, { replace: true })}>
                Show all recipes
              </Button>
            }
          >
            Try a shorter word, or a different category.
          </Message>
        ) : (
          <div className="grid gap-x-7 gap-y-11 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((recipe, index) => (
              <RecipeCard key={recipe.id} recipe={recipe} eager={index < 3} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Index;
