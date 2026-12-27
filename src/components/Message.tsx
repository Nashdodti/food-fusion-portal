import React from "react";
import { Dish, Plate } from "@/components/DishArt";

interface MessageProps {
  title: string;
  children: React.ReactNode;
  dish?: Dish;
  action?: React.ReactNode;
}

/** Shown when there is nothing to list, or something went wrong. */
export const Message = ({ title, children, dish = "pasta", action }: MessageProps) => (
  <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
    <Plate dish={dish} className="mb-6 w-44" />
    <h2 className="text-3xl font-bold">{title}</h2>
    <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{children}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
