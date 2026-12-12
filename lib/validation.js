export const MEALS = ["breakfast", "lunch", "dinner", "snack"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDate(s) {
  return typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(s));
}

const str = (v) => (typeof v === "string" ? v.trim() : "");

// Zwraca { errors, data }. partial=true pozwala pominąć pola (PATCH).
export function validateRecipe(input, partial = false) {
  const errors = {};
  const data = {};
  if (typeof input !== "object" || input === null) {
    return { errors: { body: "Oczekiwano obiektu JSON" }, data };
  }

  if (!partial || "name" in input) {
    const n = str(input.name);
    if (n.length < 3 || n.length > 100) errors.name = "Nazwa musi mieć 3-100 znaków";
    else data.name = n;
  }
  if ("description" in input) {
    const d = str(input.description);
    if (d.length > 2000) errors.description = "Opis może mieć maks. 2000 znaków";
    else data.description = d;
  }
  if (!partial || "kcal" in input) {
    const k = input.kcal;
    if (!Number.isInteger(k) || k < 0 || k > 5000) errors.kcal = "kcal musi być liczbą całkowitą 0-5000";
    else data.kcal = k;
  }
  if ("ingredients" in input) {
    const list = input.ingredients;
    if (!Array.isArray(list) || list.length > 50) {
      errors.ingredients = "Składniki muszą być tablicą (maks. 50)";
    } else {
      const clean = [];
      for (const [i, item] of list.entries()) {
        const name = str(item?.name);
        const unit = str(item?.unit);
        const amount = item?.amount;
        if (!name || name.length > 60 || !unit || unit.length > 20 ||
            typeof amount !== "number" || !(amount > 0)) {
          errors.ingredients = `Składnik #${i + 1}: wymagane name, unit i amount > 0`;
          break;
        }
        clean.push({ name, unit, amount });
      }
      if (!errors.ingredients) data.ingredients = clean;
    }
  }
  return { errors, data };
}

export function validatePlanEntry(input) {
  const errors = {};
  const data = {};
  if (typeof input !== "object" || input === null) {
    return { errors: { body: "Oczekiwano obiektu JSON" }, data };
  }
  if (!isDate(input.date)) errors.date = "Data w formacie RRRR-MM-DD";
  else data.date = input.date;
  if (!MEALS.includes(input.meal)) errors.meal = `Posiłek: ${MEALS.join(", ")}`;
  else data.meal = input.meal;
  if (!Number.isInteger(input.recipe_id) || input.recipe_id < 1) errors.recipe_id = "Podaj poprawne recipe_id";
  else data.recipe_id = input.recipe_id;
  return { errors, data };
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function parseId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}
