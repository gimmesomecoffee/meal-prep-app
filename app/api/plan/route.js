import db from "@/lib/db";
import { validatePlanEntry, readJson, isDate } from "@/lib/validation";

// GET /api/plan?from=YYYY-MM-DD&to=YYYY-MM-DD  (domyślnie wszystko)
export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  const from = sp.get("from");
  const to = sp.get("to");
  if ((from && !isDate(from)) || (to && !isDate(to))) {
    return Response.json({ errors: { range: "from/to w formacie RRRR-MM-DD" } }, { status: 400 });
  }
  const where = [];
  const params = [];
  if (from) { where.push("p.date >= ?"); params.push(from); }
  if (to) { where.push("p.date <= ?"); params.push(to); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const items = db
    .prepare(
      `SELECT p.id, p.date, p.meal, p.recipe_id, r.name AS recipe_name, r.kcal
       FROM plan_entries p JOIN recipes r ON r.id = p.recipe_id
       ${clause} ORDER BY p.date, p.id`
    )
    .all(...params);
  return Response.json({ items });
}

export async function POST(request) {
  const { errors, data } = validatePlanEntry(await readJson(request));
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 400 });

  if (!db.prepare("SELECT 1 FROM recipes WHERE id = ?").get(data.recipe_id)) {
    return Response.json({ errors: { recipe_id: "Przepis nie istnieje" } }, { status: 400 });
  }
  const info = db
    .prepare("INSERT INTO plan_entries (date, meal, recipe_id) VALUES (?, ?, ?)")
    .run(data.date, data.meal, data.recipe_id);
  const entry = db
    .prepare(
      `SELECT p.id, p.date, p.meal, p.recipe_id, r.name AS recipe_name, r.kcal
       FROM plan_entries p JOIN recipes r ON r.id = p.recipe_id WHERE p.id = ?`
    )
    .get(info.lastInsertRowid);
  return Response.json(entry, { status: 201 });
}
