import { ClipboardEvent, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { Control, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RecipeImage } from "@/components/RecipeImage";
import { recipeFieldsSchema } from "@/lib/recipe-schema";
import { Recipe, RecipeInput, useRecipes } from "@/lib/recipes";

type FormInput = z.input<typeof recipeFieldsSchema>;
type FormOutput = z.output<typeof recipeFieldsSchema>;

interface RecipeFormProps {
  initialData?: Recipe;
  onSubmit: (data: RecipeInput) => void;
  isSubmitting: boolean;
  cancelTo: string;
}

const cleanLines = (lines: string[]) => lines.map((line) => line.trim()).filter(Boolean);

interface LinesFieldProps {
  title: string;
  hint: string;
  itemName: string;
  placeholder: string;
  lines: string[];
  onChange: (lines: string[]) => void;
  error?: string;
  /** Long, numbered entries (the method) rather than short ones (ingredients). */
  steps?: boolean;
}

const LinesField = ({ title, hint, itemName, placeholder, lines, onChange, error, steps }: LinesFieldProps) => {
  const id = useId();
  const listRef = useRef<HTMLOListElement>(null);

  // Draws the new rows straight away, so fast typing lands in the right one
  const changeAndFocus = (next: string[], index: number) => {
    flushSync(() => onChange(next));
    listRef.current?.querySelectorAll<HTMLElement>("input, textarea")[index]?.focus();
  };

  const insertAfter = (index: number) => {
    changeAndFocus([...lines.slice(0, index + 1), "", ...lines.slice(index + 1)], index + 1);
  };

  const remove = (index: number) => {
    const rest = lines.filter((_, i) => i !== index);
    changeAndFocus(rest.length ? rest : [""], Math.max(0, index - 1));
  };

  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    insertAfter(index);
  };

  // Pasting a whole list fills one row per line
  const handlePaste = (event: ClipboardEvent, index: number) => {
    if (lines[index].trim()) return;
    const marker = steps ? /^\s*(?:[-•*]|(?:step\s*)?\d+[.):])\s+/i : /^\s*[-•*]\s+/;
    const pasted = cleanLines(event.clipboardData.getData("text").split(/\r?\n/).map((line) => line.replace(marker, "")));
    if (pasted.length < 2) return;
    event.preventDefault();
    changeAndFocus([...lines.slice(0, index), ...pasted, ...lines.slice(index + 1)], index + pasted.length - 1);
  };

  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-2xl font-bold">
        {title}
      </h2>
      <p className="mt-1 text-muted-foreground">{hint}</p>
      <ol ref={listRef} className="mt-4 space-y-2">
        {lines.map((line, index) => {
          const shared = {
            value: line,
            placeholder: index === 0 ? placeholder : undefined,
            "aria-label": `${itemName} ${index + 1}`,
            "aria-invalid": !!error && !line.trim(),
            onKeyDown: (event: KeyboardEvent) => handleKeyDown(event, index),
            onPaste: (event: ClipboardEvent) => handlePaste(event, index),
          };
          return (
            <li key={index} className="flex items-start gap-2">
              {steps && (
                <span aria-hidden="true" className="mt-1.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tomato font-display font-bold text-white">
                  {index + 1}
                </span>
              )}
              {steps ? (
                <Textarea
                  {...shared}
                  rows={2}
                  onChange={(event) => onChange(lines.map((old, i) => (i === index ? event.target.value : old)))}
                  className="min-h-12 text-base [field-sizing:content]"
                />
              ) : (
                <Input
                  {...shared}
                  onChange={(event) => onChange(lines.map((old, i) => (i === index ? event.target.value : old)))}
                  className="h-12 md:text-base"
                />
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove ${itemName.toLowerCase()} ${index + 1}`}
                onClick={() => remove(index)}
                className="h-12 w-11 shrink-0 text-muted-foreground"
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ol>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="button" variant="secondary" className="mt-3 h-11 rounded-full px-5" onClick={() => insertAfter(lines.length - 1)}>
        <Plus /> Add {itemName.toLowerCase()}
      </Button>
    </section>
  );
};

type FormControlProp = { control: Control<FormInput, unknown, FormOutput> };

/** Tries to load the photo, because a link to a page (such as a Google share link) isn't a photo. */
const usePhotoStatus = (url: string) => {
  const [status, setStatus] = useState<"none" | "loading" | "works" | "broken">("none");

  useEffect(() => {
    if (!url) {
      setStatus("none");
      return;
    }
    setStatus("loading");
    const photo = new Image();
    photo.onload = () => setStatus("works");
    photo.onerror = () => setStatus("broken");
    // Wait for typing to pause before trying the link
    const wait = setTimeout(() => (photo.src = url), 400);
    return () => {
      clearTimeout(wait);
      photo.onload = photo.onerror = null;
    };
  }, [url]);

  return status;
};

const PhotoCheck = ({ control }: FormControlProp) => {
  const image = useWatch({ control, name: "image_url" })?.trim() ?? "";
  const status = usePhotoStatus(image);

  return (
    <div aria-live="polite">
      {status === "broken" && (
        <p className="text-sm font-medium leading-relaxed text-destructive">
          No photo at this link. Open the picture on its own, press and hold it (or right-click), choose "Copy image
          address", and paste that here.
        </p>
      )}
      {status === "works" && (
        <div className="flex items-center gap-3 lg:hidden">
          <img src={image} alt="" className="h-16 w-20 rounded-lg object-cover" />
          <p className="text-sm text-muted-foreground">This photo appears on the recipe.</p>
        </div>
      )}
    </div>
  );
};

const Preview = ({ control }: FormControlProp) => {
  const [title, category, image] = useWatch({ control, name: ["title", "category", "image_url"] });
  const status = usePhotoStatus(image.trim());
  return (
    <aside className="hidden lg:block" aria-label="Photo preview">
      <div className="sticky top-6">
        <div className="aspect-[4/3] overflow-hidden rounded-3xl">
          <RecipeImage title={title.trim() || "Pasta"} category={category} src={image.trim()} eager />
        </div>
        <p className="mt-4 break-words font-display text-2xl font-bold">{title.trim() || "Your recipe"}</p>
        <p className="mt-1 text-muted-foreground">
          {status === "works" ? "This photo appears on the recipe." : "Without a photo, the recipe gets a drawing like this."}
        </p>
      </div>
    </aside>
  );
};

export const RecipeForm = ({ initialData, onSubmit, isSubmitting, cancelTo }: RecipeFormProps) => {
  const [ingredients, setIngredients] = useState(initialData?.ingredients.length ? initialData.ingredients : [""]);
  const [instructions, setInstructions] = useState(initialData?.instructions.length ? initialData.instructions : [""]);
  const [triedToSave, setTriedToSave] = useState(false);
  const { data: recipes } = useRecipes();
  const categories = [...new Set(recipes?.map(({ category }) => category?.trim()).filter(Boolean))].sort();

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(recipeFieldsSchema),
    defaultValues: {
      title: initialData?.title ?? "",
      description: initialData?.description ?? "",
      category: initialData?.category ?? "",
      prep_time: initialData?.prep_time ?? 10,
      cook_time: initialData?.cook_time ?? 20,
      servings: initialData?.servings ?? 4,
      image_url: initialData?.image_url ?? "",
    },
  });

  const cleanIngredients = cleanLines(ingredients);
  const cleanInstructions = cleanLines(instructions);

  const save = (values: FormOutput) => {
    if (!cleanIngredients.length || !cleanInstructions.length) return;
    onSubmit({
      title: values.title,
      description: values.description,
      category: values.category,
      prep_time: values.prep_time,
      cook_time: values.cook_time,
      servings: values.servings,
      image_url: values.image_url,
      ingredients: cleanIngredients,
      instructions: cleanInstructions,
    });
  };

  const textField = (name: "title" | "description" | "category" | "image_url", label: string, placeholder: string, list?: string) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base">{label}</FormLabel>
          <FormControl>
            <Input className="h-12 md:text-base" placeholder={placeholder} list={list} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  const numberField = (name: "prep_time" | "cook_time" | "servings", label: string, min: number) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-base">{label}</FormLabel>
          <FormControl>
            <Input type="number" inputMode="numeric" min={min} className="h-12 md:text-base" {...field} value={field.value as string | number} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <div className="grid gap-14 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
        <form
          noValidate
          className="space-y-12"
          onSubmit={(event) => {
            setTriedToSave(true);
            form.handleSubmit(save)(event);
          }}
        >
          <div className="space-y-6">
            {textField("title", "Name", "Tomato basil pasta")}
            {textField("description", "Short description (optional)", "A weeknight favourite with a bright, garlicky sauce")}
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
              {numberField("prep_time", "Prep (minutes)", 1)}
              {numberField("cook_time", "Cook (minutes)", 0)}
              {numberField("servings", "Serves", 1)}
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {textField("category", "Category (optional)", "Dinner", "categories")}
              <div className="space-y-2">
                {textField("image_url", "Photo link (optional)", "https://")}
                <PhotoCheck control={form.control} />
              </div>
            </div>
            <datalist id="categories">
              {categories.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <LinesField
            title="Ingredients"
            hint="Start each one with an amount, like 2 tbsp soy sauce. Press Enter for the next one, or paste a whole list."
            itemName="Ingredient"
            placeholder="2 cups flour"
            lines={ingredients}
            onChange={setIngredients}
            error={triedToSave && !cleanIngredients.length ? "Add at least one ingredient" : undefined}
          />
          <LinesField
            steps
            title="Method"
            hint="One thing to do per step. Say how hot, how many minutes, and how it looks when it's done. Press Enter for the next step."
            itemName="Step"
            placeholder="Fry the onions on medium heat for 8 minutes, until golden"
            lines={instructions}
            onChange={setInstructions}
            error={triedToSave && !cleanInstructions.length ? "Add at least one step" : undefined}
          />

          <div className="flex flex-wrap gap-3 border-t pt-8">
            <Button type="submit" size="lg" className="h-12 rounded-full px-8 text-base" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : initialData ? "Save changes" : "Add recipe"}
            </Button>
            <Button asChild variant="ghost" size="lg" className="h-12 rounded-full px-6 text-base">
              <Link to={cancelTo}>Cancel</Link>
            </Button>
          </div>
        </form>
        <Preview control={form.control} />
      </div>
    </Form>
  );
};
