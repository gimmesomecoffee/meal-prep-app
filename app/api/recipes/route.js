import db from "@/lib/db";
import { validateRecipe, readJson } from "@/lib/validation";

const SORTABLE = ["id", "name", "kcal", "created_at"];

// GET /api/recipes?q=&max_kcal=&sort=&order=&page=&limit=
export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  const where = [];
  const params = [];

  const q = sp.get("q");
  if (q) { where.push("(name LIKE ? OR description LIKE ?)"); params.push(`%${q}%`, `%${q}%`); }
  const maxKcal = parseInt(sp.get("max_kcal"));
  if (Number.isFinite(maxKcal)) { where.push("kcal <= ?"); params.push(maxKcal); }

  const sort = SORTABLE.includes(sp.get("sort")) ? sp.get("sort") : "id";
  const order = sp.get("order") === "asc" ? "ASC" : "DESC";
  const page = Math.max(1, parseInt(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(sp.get("limit")) || 10));

  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = db.prepare(`SELECT COUNT(*) AS c FROM recipes ${clause}`).get(...params).c;
  const items = db
    .prepare(`SELECT * FROM recipes ${clause} ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  return Response.json({ items, total, page, limit });
}

export async function POST(request) {
  const { errors, data } = validateRecipe(await readJson(request));
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 });

  const create = db.transaction(() => {
    const info = db
      .prepare("INSERT INTO recipes (name, description, kcal) VALUES (?, ?, ?)")
      .run(data.name, data.description ?? "", data.kcal);
    const ins = db.prepare("INSERT INTO ingredients (recipe_id, name, amount, unit) VALUES (?, ?, ?, ?)");
    for (const i of data.ingredients ?? []) ins.run(info.lastInsertRowid, i.name, i.amount, i.unit);
    return info.lastInsertRowid;
  });
  const id = create();
  const recipe = db.prepare("SELECT * FROM recipes WHERE id = ?").get(id);
  recipe.ingredients = db.prepare("SELECT name, amount, unit FROM ingredients WHERE recipe_id = ?").all(id);
  return Response.json(recipe, { status: 201 });
}
