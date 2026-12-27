# FoodFusion

A recipe site for home cooks. Search by dish, or by what's already in your kitchen.

**Live:** https://food-fusion-portal.vercel.app

[![FoodFusion's home page, with a search box and recipe categories](docs/home.jpg)](https://food-fusion-portal.vercel.app)

## What you can do

- **Find a recipe** by name, ingredient or category, and sort by newest, quickest or A to Z.
- **Change the servings**, and the ingredient amounts change with them.
- **Tick things off as you cook**, both ingredients and steps.
- **Add your own recipe.** Anyone can add one. Editing and deleting need a password.

## How it's built

- **Site:** React, TypeScript, Vite, Tailwind CSS and shadcn/ui
- **Server:** one Vercel function, `api/recipes.ts`, which checks each recipe and the password
- **Recipes:** one private file, `recipes.json`, in the project's Vercel Blob store

If two people save at the same moment, the second save starts again from the newest list, so no recipe is lost.

## Run it on your computer

You need Node.js.

```sh
npm install
npm run dev
```

Your copy reads and saves through the live site, so a recipe you add there shows up for everyone.

## Change the password

Editing and deleting use the `RECIPE_PASSWORD` environment variable, which needs at least 10 characters. To change it, open the project in Vercel, go to **Settings > Environment Variables**, then redeploy.

First made with [Lovable](https://lovable.dev). The old Lovable database is no longer used.
