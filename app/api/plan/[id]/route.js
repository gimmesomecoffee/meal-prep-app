import db from "@/lib/db";
import { parseId } from "@/lib/validation";

export async function DELETE(_req, context) {
  const id = parseId((await context.params).id);
  const info = id ? db.prepare("DELETE FROM plan_entries WHERE id = ?").run(id) : { changes: 0 };
  return info.changes
    ? new Response(null, { status: 204 })
    : Response.json({ error: "Nie znaleziono wpisu planu" }, { status: 404 });
}
