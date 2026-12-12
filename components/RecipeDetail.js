"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import RecipeForm from "@/components/RecipeForm";
import { api } from "@/lib/client";

export default function RecipeDetail({ id }) {
  const router = useRouter();
  const [recipe, setRecipe] = useState(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/recipes/${id}`).then(setRecipe).catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    if (!confirm(`Usunąć przepis „${recipe.name}”? Zniknie też z planu.`)) return;
    try {
      await api(`/recipes/${id}`, { method: "DELETE" });
      router.push("/przepisy");
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) {
    return (
      <>
        <Link href="/przepisy">‹ Przepisy</Link>
        <div className="alert alert-danger mt-3" role="alert">{error}</div>
      </>
    );
  }
  if (!recipe) return <div className="text-muted text-center py-4">Ładowanie…</div>;

  return (
    <>
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/przepisy">Przepisy</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{recipe.name}</li>
        </ol>
      </nav>
      {editing ? (
        <div className="row">
          <div className="col-12 col-lg-8">
            <h1 className="mb-4">Edycja przepisu</h1>
            <div className="card"><div className="card-body p-4">
              <RecipeForm recipe={recipe} onSaved={(saved) => { setRecipe(saved); setEditing(false); }} />
            </div></div>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <div className="card h-100"><div className="card-body p-4">
              <h1 className="h2 mb-2">{recipe.name}</h1>
              <span className="badge rounded-pill kcal-badge fs-6 mb-3">{recipe.kcal} kcal na porcję</span>
              {recipe.description ? <p className="mb-4">{recipe.description}</p> : <p className="text-muted mb-4">Brak opisu.</p>}
              <div className="d-flex gap-2">
                <button className="btn btn-primary" onClick={() => setEditing(true)}>Edytuj</button>
                <button className="btn btn-outline-danger" onClick={remove}>Usuń</button>
              </div>
            </div></div>
          </div>
          <div className="col-12 col-lg-5">
            <div className="card h-100">
              <div className="card-header bg-white py-3"><h2 className="h6 fw-bold mb-0">Składniki</h2></div>
              {recipe.ingredients.length ? (
                <ul className="list-group list-group-flush" data-testid="ingredients">
                  {recipe.ingredients.map((i, idx) => (
                    <li key={idx} className="list-group-item d-flex justify-content-between">
                      <span>{i.name}</span>
                      <span className="fw-semibold">{i.amount} {i.unit}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="card-body text-muted">Brak składników.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
