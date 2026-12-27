import { useEffect, useState } from "react";
import { DishArt } from "@/components/DishArt";
import { cn } from "@/lib/utils";

interface RecipeImageProps {
  title: string;
  category?: string | null;
  src?: string | null;
  eager?: boolean;
  className?: string;
}

/** The recipe's photo, or a drawing when there is no photo or it fails to load. */
export const RecipeImage = ({ title, category, src, eager, className }: RecipeImageProps) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) return <DishArt title={title} category={category} className={className} />;

  return (
    <img
      src={src}
      alt={title}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("h-full w-full bg-muted object-cover", className)}
    />
  );
};
