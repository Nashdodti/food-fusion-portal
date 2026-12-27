import { useEffect } from "react";

export const usePageTitle = (title?: string) => {
  useEffect(() => {
    document.title = title ? `${title} | FoodFusion` : "FoodFusion | Recipes worth cooking again";
  }, [title]);
};
