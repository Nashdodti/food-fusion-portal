// TEMPORARY: runs the real handlers against the real storage, on previews only
import { get, head } from "@vercel/blob";
import type { Recipe } from "../src/lib/recipe-schema.js";
import { DELETE as remove, GET as list, POST as add, PUT as edit } from "./recipes.js";

export const GET = async () => {
  if (process.env.VERCEL_ENV !== "preview") return new Response("Not found", { status: 404 });
  const password = process.env.RECIPE_PASSWORD?.trim() ?? "";
  const call = async (action: (request: Request) => Promise<Response>, method: string, query: string, body?: unknown, secret?: string) => {
    const response = await action(
      new Request(`http://localhost/api/recipes${query}`, {
        method,
        headers: { "x-real-ip": `self-check-${secret === undefined ? "open" : "secret"}`, ...(secret === undefined ? {} : { "x-recipe-password": encodeURIComponent(secret) }) },
        body: body ? JSON.stringify(body) : undefined,
      }),
    );
    return { status: response.status, body: await response.json() };
  };
  const all = async () => (await call(list, "GET", "")).body as Recipe[];
  const recipe = { title: "Self-check", prep_time: 1, cook_time: 0, servings: 1, ingredients: ["1 cup water"], instructions: ["Boil"] };

  const before = await all();
  const target = before[0].id;
  const report: Record<string, unknown> = { count: before.length };
  report.editNoPassword = (await call(edit, "PUT", `?id=${target}`, recipe)).status;
  report.deleteNoPassword = (await call(remove, "DELETE", `?id=${target}`)).status;
  report.editOldPassword = (await call(edit, "PUT", `?id=${target}`, recipe, "9090")).status;
  report.deleteOldPassword = (await call(remove, "DELETE", `?id=${target}`, undefined, "9090")).status;
  report.untouchedAfterRefusals = JSON.stringify(await all()) === JSON.stringify(before);
  report.checkRightPassword = (await call(add, "POST", "?check-password", undefined, password)).status;

  const added = await Promise.all([1, 2].map((n) => call(add, "POST", "", { ...recipe, title: `Self-check ${n}` })));
  report.addTwoAtOnce = added.map((result) => result.status);
  const ids = added.filter((result) => result.status === 201).map((result) => (result.body as Recipe).id);
  report.countAfterAdd = (await all()).length;
  if (ids[0]) {
    report.edit = (await call(edit, "PUT", `?id=${ids[0]}`, { ...recipe, title: "Self-check edited" }, password)).status;
    report.editSaved = (await all()).find((item) => item.id === ids[0])?.title;
  }
  report.delete = [];
  for (const id of ids) (report.delete as number[]).push((await call(remove, "DELETE", `?id=${id}`, undefined, password)).status);
  report.sameAsBefore = JSON.stringify(await all()) === JSON.stringify(before);
  report.downloadEtag = (await get("recipes.json", { access: "private", useCache: false }))?.blob.etag;
  report.etag = (await head("recipes.json")).etag;
  return Response.json(report);
};
