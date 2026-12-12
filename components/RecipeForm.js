"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

const EMPTY_ING = { name: "", amount: "", unit: "g" };

// Walidacja w interfejsie (szybka informacja dla użytkownika); serwer waliduje te same reguły niezależnie.
function validateClient({ name, kcal, description, ingredients }) {
  const errors = {};
  const n = name.trim();
  if (n.length < 3 || n.length > 100) errors.name = "Nazwa musi mieć 3-100 znaków";
  const k = Number(kcal);
  if (kcal === "" || !Number.isInteger(k) || k < 0 || k > 5000) {
    errors.kcal = "kcal musi być liczbą całkowitą 0-5000";
  }
  if (description.length > 2000) errors.description = "Opis może mieć maks. 2000 znaków";
  const filled = ingredients.filter((i) => i.name.trim() || i.amount !== "");
  for (const [idx, i] of filled.entries()) {
    if (!i.name.trim() || !i.unit.trim() || !(Number(i.amount) > 0)) {
      errors.ingredients = `Składnik #${idx + 1}: wymagane name, unit i amount > 0`;
      break;
    }
  }
  return errors;
}

export default function RecipeForm({ recipe, onSaved }) {
  const router = useRouter();
  const [name, setName] = useState(recipe?.name ?? "");
  const [description, setDescription] = useState(recipe?.description ?? "");
  const [kcal, setKcal] = useState(recipe?.kcal ?? "");
  const [ingredients, setIngredients] = useState(
    recipe?.ingredients?.length ? recipe.ingredients.map((i) => ({ ...i })) : [{ ...EMPTY_ING }]
  );
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const setIng = (idx, patch) =>
    setIngredients(ingredients.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setMessage("");
    const clientErrors = validateClient({ name, kcal, description, ingredients });
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    const payload = {
      name,
      description,
      kcal: kcal === "" ? null : Number(kcal),
      ingredients: ingredients
        .filter((i) => i.name.trim() || i.amount !== "")
        .map((i) => ({ name: i.name, unit: i.unit, amount: Number(i.amount) })),
    };
    setSaving(true);
    try {
      const saved = await api(recipe ? `/recipes/${recipe.id}` : "/recipes", {
        method: recipe ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      if (onSaved) {
        onSaved(saved);
        return;
      }
      router.push(`/przepisy/${saved.id}`);
      router.refresh();
    } catch (err) {
      setErrors(err.fields || {});
      setMessage(err.message);
      setSaving(false);
    }
  }

  const invalid = (f) => (errors[f] ? "is-invalid" : "");

  return (
    <form onSubmit={submit} noValidate>
      {message && Object.keys(errors).length === 0 && <div className="alert alert-danger">{message}</div>}

      <div className="mb-3">
        <label htmlFor="name" className="form-label">Nazwa</label>
        <input id="name" className={`form-control ${invalid("name")}`} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="invalid-feedback">{errors.name}</div>
      </div>

      <div className="mb-3">
        <label htmlFor="kcal" className="form-label">Kalorie (na porcję)</label>
        <input id="kcal" type="number" className={`form-control ${invalid("kcal")}`} value={kcal} onChange={(e) => setKcal(e.target.value)} />
        <div className="invalid-feedback">{errors.kcal}</div>
      </div>

      <div className="mb-3">
        <label htmlFor="description" className="form-label">Opis</label>
        <textarea id="description" rows={3} className={`form-control ${invalid("description")}`} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="invalid-feedback">{errors.description}</div>
      </div>

      <fieldset className="mb-3">
        <legend className="form-label fs-6">Składniki</legend>
        {ingredients.map((ing, idx) => (
          <div key={idx} className="row g-2 mb-2">
            <div className="col-6">
              <input className="form-control" placeholder="Nazwa" aria-label={`Składnik ${idx + 1} nazwa`} value={ing.name} onChange={(e) => setIng(idx, { name: e.target.value })} />
            </div>
            <div className="col-3">
              <input className="form-control" type="number" step="any" placeholder="Ilość" aria-label={`Składnik ${idx + 1} ilość`} value={ing.amount} onChange={(e) => setIng(idx, { amount: e.target.value })} />
            </div>
            <div className="col-2">
              <input className="form-control" placeholder="j." aria-label={`Składnik ${idx + 1} jednostka`} value={ing.unit} onChange={(e) => setIng(idx, { unit: e.target.value })} />
            </div>
            <div className="col-1 d-flex align-items-center">
              <button type="button" className="btn btn-sm btn-outline-danger px-2" onClick={() => setIngredients(ingredients.filter((_, i) => i !== idx))} aria-label={`Usuń składnik ${idx + 1}`}>×</button>
            </div>
          </div>
        ))}
        {errors.ingredients && <div className="text-danger small mb-2">{errors.ingredients}</div>}
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setIngredients([...ingredients, { ...EMPTY_ING }])}>
          + Składnik
        </button>
      </fieldset>

      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Zapisywanie…" : "Zapisz"}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={() => router.back()}>Anuluj</button>
      </div>
    </form>
  );
}
