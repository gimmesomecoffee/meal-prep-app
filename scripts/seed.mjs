// Wczytuje przepisy z data/ (poza repozytorium) do bazy i układa przykładowy plan na bieżący tydzień.
// Uruchomienie: npm run seed
import fs from "node:fs";
import path from "node:path";
import db from "../lib/db.js";

const dir = path.join(process.cwd(), "data");
const recipesFile = path.join(dir, "recipes.json");
const ingredientsFile = path.join(dir, "ingredients.json");

if (!fs.existsSync(recipesFile)) {
  console.error("Brak data/recipes.json - nic do zaimportowania.");
  process.exit(1);
}

const recipes = JSON.parse(fs.readFileSync(recipesFile, "utf8"));
const ingredients = fs.existsSync(ingredientsFile)
  ? JSON.parse(fs.readFileSync(ingredientsFile, "utf8"))
  : {};
const DIFFICULTY = { VERY_EASY: "bardzo łatwy", EASY: "łatwy", MEDIUM: "średni", HARD: "trudny" };

const insRecipe = db.prepare("INSERT INTO recipes (name, description, kcal) VALUES (?, ?, ?)");
const insIngredient = db.prepare(
  "INSERT INTO ingredients (recipe_id, name, amount, unit) VALUES (?, ?, ?, ?)"
);
const insPlan = db.prepare("INSERT INTO plan_entries (date, meal, recipe_id) VALUES (?, ?, ?)");

const localIdBySourceId = {};

db.transaction(() => {
  db.exec("DELETE FROM plan_entries; DELETE FROM ingredients; DELETE FROM recipes;");

  for (const r of recipes) {
    const kcal = Math.round((r.kcalMin + r.kcalMax) / 2);
    const desc = `Czas: ${r.prepTime} min, trudność: ${DIFFICULTY[r.difficulty] ?? r.difficulty}`;
    const { lastInsertRowid } = insRecipe.run(r.name, desc, kcal);
    localIdBySourceId[r.id] = lastInsertRowid;
    for (const i of ingredients[r.id] ?? []) {
      insIngredient.run(lastInsertRowid, i.name, i.amount, i.unit);
    }
  }

  // Plan: przepisy ze składnikami rozłożone na 7 dni od dziś.
  const withIngredients = Object.keys(ingredients).map((id) => localIdBySourceId[id]).filter(Boolean);
  const meals = ["breakfast", "lunch", "dinner"];
  const start = new Date();
  for (let d = 0; d < 7; d++) {
    const date = new Date(start.getTime() + d * 86400000).toISOString().slice(0, 10);
    meals.forEach((meal, m) => {
      insPlan.run(date, meal, withIngredients[(d * 3 + m) % withIngredients.length]);
    });
  }
})();

const n = db.prepare("SELECT COUNT(*) AS c FROM recipes").get().c;
const p = db.prepare("SELECT COUNT(*) AS c FROM plan_entries").get().c;
console.log(`Zaimportowano ${n} przepisów i ${p} wpisów planu.`);
