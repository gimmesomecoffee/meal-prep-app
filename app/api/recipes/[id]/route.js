import db from "@/lib/db";
import { validateRecipe, readJson, parseId } from "@/lib/validation";

const notFound = () => Response.json({ error: "Nie znaleziono przepisu" }, { status: 404 });

function load(id) {
  const recipe = db.prepare("SELECT * FROM recipes WHERE id = ?").get(id);
  if (!recipe) return null;
  recipe.ingredients = db.prepare("SELECT name, amount, unit FROM ingredients WHERE recipe_id = ?").all(id);
  return recipe;
}

export async function GET(_req, context) {
  const id = parseId((await context.params).id);
  const recipe = id && load(id);
  return recipe ? Response.json(recipe) : notFound();
}

async function update(request, context, partial) {
  const id = parseId((await context.params).id);
  const existing = id && load(id);
  if (!existing) return notFound();

  const { errors, data } = validateRecipe(await readJson(request), partial);
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 });

  const merged = { ...existing, ...data };
  db.transaction(() => {
    db.prepare("UPDATE recipes SET name=?, description=?, kcal=? WHERE id=?")
      .run(merged.name, merged.description, merged.kcal, id);
    if (data.ingredients) {
      db.prepare("DELETE FROM ingredients WHERE recipe_id = ?").run(id);
      const ins = db.prepare("INSERT INTO ingredients (recipe_id, name, amount, unit) VALUES (?, ?, ?, ?)");
      for (const i of data.ingredients) ins.run(id, i.name, i.amount, i.unit);
    }
  })();
  return Response.json(load(id));
}

export const PUT = (req, ctx) => update(req, ctx, false);
export const PATCH = (req, ctx) => update(req, ctx, true);

export async function DELETE(_req, context) {
  const id = parseId((await context.params).id);
  const info = id ? db.prepare("DELETE FROM recipes WHERE id = ?").run(id) : { changes: 0 };
  return info.changes ? new Response(null, { status: 204 }) : notFound();
}
