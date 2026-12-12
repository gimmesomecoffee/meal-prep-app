import db from "@/lib/db";
import { isDate } from "@/lib/validation";

// GET /api/shopping?from=YYYY-MM-DD&to=YYYY-MM-DD
// Lista zakupów: składniki zaplanowanych posiłków zsumowane po nazwie i jednostce.
export async function GET(request) {
  const sp = new URL(request.url).searchParams;
  const from = sp.get("from");
  const to = sp.get("to");
  if (!isDate(from) || !isDate(to)) {
    return Response.json({ errors: { range: "Wymagane from i to (RRRR-MM-DD)" } }, { status: 400 });
  }
  const items = db
    .prepare(
      `SELECT LOWER(i.name) AS name, i.unit, SUM(i.amount) AS amount
       FROM plan_entries p JOIN ingredients i ON i.recipe_id = p.recipe_id
       WHERE p.date >= ? AND p.date <= ?
       GROUP BY LOWER(i.name), i.unit ORDER BY name`
    )
    .all(from, to);
  return Response.json({ from, to, items });
}
