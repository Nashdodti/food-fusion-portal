import { Link, useLocation } from "react-router-dom";
import { Clock, Users } from "lucide-react";
import { RecipeImage } from "@/components/RecipeImage";
import { formatMinutes, Recipe } from "@/lib/recipes";

interface RecipeCardProps {
  recipe: Recipe;
  eager?: boolean;
}

export const RecipeCard = ({ recipe, eager }: RecipeCardProps) => {
  const { search } = useLocation();

  return (
    <article className="group relative">
      <div className="aspect-[4/3] overflow-hidden rounded-2xl">
        <RecipeImage
          title={recipe.title}
          category={recipe.category}
          src={recipe.image_url}
          eager={eager}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
      </div>
      <h2 className="mt-4 line-clamp-2 text-xl font-semibold leading-snug">
        <Link
          to={`/recipes/${recipe.id}`}
          state={{ from: search }}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-4 group-hover:underline group-hover:decoration-tomato group-hover:decoration-2 group-hover:underline-offset-4"
        >
          {recipe.title}
        </Link>
      </h2>
      {recipe.description && (
        <p className="mt-1 line-clamp-2 leading-relaxed text-muted-foreground">{recipe.description}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="h-4 w-4" aria-hidden="true" />
          {formatMinutes(recipe.prep_time + recipe.cook_time)}
        </span>
        <span className="flex items-center gap-1.5">
          <Users className="h-4 w-4" aria-hidden="true" />
          Serves {recipe.servings}
        </span>
        {recipe.category && <span className="text-tomato">{recipe.category}</span>}
      </div>
    </article>
  );
};
