
import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Edit, Trash, ArrowLeft, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";

type Recipe = Tables<"recipes">;

const RecipeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const { data: recipe, isLoading, error } = useQuery({
    queryKey: ["recipe", id],
    queryFn: async () => {
      if (!id) throw new Error("Recipe ID is required");
      
      const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .eq("id", id)
        .single();
      
      if (error) {
        throw new Error(error.message);
      }
      
      return data as Recipe;
    },
    enabled: !!id,
  });

  const deleteRecipe = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Recipe ID is required");
      
      const { error } = await supabase
        .from("recipes")
        .delete()
        .eq("id", id);
      
      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
      toast({
        title: "Success",
        description: "Recipe deleted successfully",
      });
      navigate("/");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete recipe: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = () => {
    setIsDeleteDialogOpen(true);
    setPassword("");
    setPasswordError("");
  };

  const handleConfirmDelete = () => {
    const correctPassword = "9090";
    
    if (password === correctPassword) {
      deleteRecipe.mutate();
      setIsDeleteDialogOpen(false);
    } else {
      setPasswordError("Incorrect password. Please try again.");
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-1/2" />
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-2/3" />
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !recipe) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto text-center py-12">
          <p className="text-red-500 mb-4">Error loading recipe</p>
          <Button asChild>
            <Link to="/">Go Back</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-6">
          <Button variant="ghost" asChild className="pl-0 mb-4">
            <Link to="/">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to Recipes
            </Link>
          </Button>
          
          {/* Mobile-friendly header with title and action buttons */}
          <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-start">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{recipe.title}</h1>
              {recipe.description && (
                <p className="text-gray-600 mt-2">{recipe.description}</p>
              )}
              
              <div className="flex flex-wrap items-center gap-3 md:gap-4 mt-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>Prep: {recipe.prep_time} min</span>
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>Cook: {recipe.cook_time} min</span>
                </div>
                <div>
                  <span>Servings: {recipe.servings}</span>
                </div>
                {recipe.category && (
                  <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs">
                    {recipe.category}
                  </span>
                )}
              </div>
            </div>
            
            {/* Fixed position buttons on mobile, regular position on desktop */}
            {isMobile ? (
              <div className="fixed bottom-4 right-4 z-10 flex gap-2">
                <Button variant="outline" asChild className="bg-white shadow-md">
                  <Link to={`/recipes/edit/${recipe.id}`}>
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Link>
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={handleDeleteClick} 
                  disabled={deleteRecipe.isPending}
                  className="shadow-md"
                >
                  <Trash className="h-4 w-4 mr-1" /> Delete
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" asChild>
                  <Link to={`/recipes/edit/${recipe.id}`}>
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Link>
                </Button>
                <Button variant="destructive" onClick={handleDeleteClick} disabled={deleteRecipe.isPending}>
                  <Trash className="h-4 w-4 mr-1" /> Delete
                </Button>
              </div>
            )}
          </div>
        </div>
        
        {/* Delete Confirmation Dialog with Password */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Recipe</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-4 py-2">
                  <p>This action cannot be undone. Please enter the admin password to confirm deletion.</p>
                  <div className="flex items-center">
                    <Shield className="h-4 w-4 mr-2 text-amber-500" />
                    <span className="text-amber-500 font-medium">Password protected</span>
                  </div>
                  <Input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={passwordError ? "border-red-500" : ""}
                  />
                  {passwordError && (
                    <p className="text-red-500 text-sm">{passwordError}</p>
                  )}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleConfirmDelete();
                }}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Recipe
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        
        {recipe.image_url && (
          <div className="my-6 rounded-lg overflow-hidden">
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="w-full h-auto max-h-[400px] object-cover"
            />
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <h2 className="text-xl font-semibold mb-4">Ingredients</h2>
            <ul className="space-y-2">
              {recipe.ingredients.map((ingredient, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-orange-600">•</span>
                  <span>{ingredient}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="md:col-span-2">
            <h2 className="text-xl font-semibold mb-4">Instructions</h2>
            <ol className="space-y-4">
              {recipe.instructions.map((instruction, index) => (
                <li key={index} className="flex gap-3">
                  <span className="flex-shrink-0 bg-orange-600 text-white w-6 h-6 rounded-full flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span>{instruction}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        
        {/* Add spacing at the bottom for mobile to prevent content being hidden behind fixed buttons */}
        {isMobile && <div className="h-16"></div>}
      </div>
    </Layout>
  );
};

export default RecipeDetail;
