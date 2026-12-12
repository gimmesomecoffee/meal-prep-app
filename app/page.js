"use client";

import { useCallback, useEffect, useState } from "react";
import { MEAL_LABELS, addDays, api, mondayOf, toISO } from "@/lib/client";
import RecipePicker from "@/components/RecipePicker";

const DAY_NAMES = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];

export default function PlanPage() {
  const [weekStart, setWeekStart] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [picker, setPicker] = useState(null); // { date, meal }

  const days = weekStart ? Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)) : [];
  const from = days.length ? toISO(days[0]) : "";
  const to = days.length ? toISO(days[6]) : "";
  const [today, setToday] = useState("");

  useEffect(() => {
    setWeekStart(mondayOf(new Date()));
    setToday(toISO(new Date()));
  }, []);

  const load = useCallback(async () => {
    if (!from) return;
    setLoading(true);
    setError("");
    try {
      const data = await api(`/plan?from=${from}&to=${to}`);
      setEntries(data.items);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function addEntry(recipe) {
    try {
      await api("/plan", {
        method: "POST",
        body: JSON.stringify({ date: picker.date, meal: picker.meal, recipe_id: recipe.id }),
      });
      setPicker(null);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeEntry(id) {
    try {
      await api(`/plan/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const weekTotal = entries.reduce((s, e) => s + e.kcal, 0);
  const plannedDays = new Set(entries.map((e) => e.date)).size;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Plan tygodnia</h1>
          <div className="text-muted">{from} – {to}</div>
        </div>
        <div className="btn-group" role="group" aria-label="Zmiana tygodnia">
          <button className="btn btn-outline-primary" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Poprzedni tydzień">
            ‹ Poprzedni
          </button>
          <button className="btn btn-outline-primary" onClick={() => setWeekStart(mondayOf(new Date()))}>
            Dziś
          </button>
          <button className="btn btn-outline-primary" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Następny tydzień">
            Następny ›
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-4">
          <div className="card stat-tile h-100"><div className="card-body py-2 px-3">
            <div className="small text-muted">Tydzień</div>
            <div className="stat-value fw-bold text-nowrap">{weekTotal} kcal</div>
          </div></div>
        </div>
        <div className="col-4">
          <div className="card stat-tile h-100"><div className="card-body py-2 px-3">
            <div className="small text-muted">Średnio / dzień</div>
            <div className="stat-value fw-bold text-nowrap">{plannedDays ? Math.round(weekTotal / plannedDays) : 0} kcal</div>
          </div></div>
        </div>
        <div className="col-4">
          <div className="card stat-tile h-100"><div className="card-body py-2 px-3">
            <div className="small text-muted">Posiłki</div>
            <div className="stat-value fw-bold text-nowrap">{entries.length}</div>
          </div></div>
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted mb-3">
          <div className="spinner-border spinner-border-sm" aria-hidden="true" /> Ładowanie…
        </div>
      )}

      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xxl-4 g-3">
        {days.map((d, idx) => {
          const iso = toISO(d);
          const dayEntries = entries.filter((e) => e.date === iso);
          const total = dayEntries.reduce((s, e) => s + e.kcal, 0);
          return (
            <div key={iso} className="col">
              <section className={`card day-card h-100 ${iso === today ? "today" : ""}`} aria-label={DAY_NAMES[idx]}>
                <div className="card-header d-flex justify-content-between align-items-center py-3">
                  <div>
                    <div className="fw-bold">{DAY_NAMES[idx]}</div>
                    <div className="small text-muted">
                      {iso.slice(8)}.{iso.slice(5, 7)}{iso === today ? " · dziś" : ""}
                    </div>
                  </div>
                  <span className="badge rounded-pill kcal-badge fs-6" data-testid={`kcal-${iso}`}>{total} kcal</span>
                </div>
                <div className="card-body">
                  {Object.entries(MEAL_LABELS).map(([meal, label]) => {
                    const items = dayEntries.filter((e) => e.meal === meal);
                    return (
                      <div key={meal} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="meal-name">{label}</span>
                          <button
                            className="btn btn-link btn-sm p-0 text-decoration-none"
                            onClick={() => setPicker({ date: iso, meal })}
                            aria-label={`Dodaj: ${label}, ${iso}`}
                          >
                            + Dodaj
                          </button>
                        </div>
                        {items.length === 0 && <div className="small text-muted fst-italic">brak</div>}
                        <ul className="list-group list-group-flush">
                          {items.map((e) => (
                            <li key={e.id} className="list-group-item plan-entry d-flex justify-content-between align-items-start gap-2 px-2 py-2">
                              <div className="small">
                                <div className="fw-semibold">{e.recipe_name}</div>
                                <div className="text-muted">{e.kcal} kcal</div>
                              </div>
                              <button
                                className="btn-close btn-sm"
                                onClick={() => removeEntry(e.id)}
                                aria-label={`Usuń ${e.recipe_name}`}
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          );
        })}
      </div>

      {picker && (
        <RecipePicker
          title={`${MEAL_LABELS[picker.meal]}, ${picker.date}`}
          onPick={addEntry}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}
