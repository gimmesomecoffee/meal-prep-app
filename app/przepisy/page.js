"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

const LIMIT = 10;

export default function RecipesPage() {
  const [q, setQ] = useState("");
  const [maxKcal, setMaxKcal] = useState("");
  const [sort, setSort] = useState("name:asc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      const [field, order] = sort.split(":");
      const params = new URLSearchParams({ page, limit: LIMIT, sort: field, order });
      if (q) params.set("q", q);
      if (maxKcal) params.set("max_kcal", maxKcal);
      try {
        setData(await api(`/recipes?${params}`));
        setError("");
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, maxKcal, sort, page]);

  const pages = Math.max(1, Math.ceil(data.total / LIMIT));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Przepisy</h1>
          <div className="text-muted">{data.total} w bazie</div>
        </div>
        <Link href="/przepisy/nowy" className="btn btn-accent">+ Nowy przepis</Link>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <input className="form-control" type="search" placeholder="Szukaj przepisu…" aria-label="Szukaj przepisu"
                value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <div className="col-6 col-md-3">
              <input className="form-control" type="number" min="0" placeholder="Maks. kcal" aria-label="Maksymalna liczba kcal"
                value={maxKcal} onChange={(e) => { setMaxKcal(e.target.value); setPage(1); }} />
            </div>
            <div className="col-6 col-md-3">
              <select className="form-select" aria-label="Sortowanie" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                <option value="name:asc">Nazwa A–Z</option>
                <option value="name:desc">Nazwa Z–A</option>
                <option value="kcal:asc">kcal rosnąco</option>
                <option value="kcal:desc">kcal malejąco</option>
                <option value="id:desc">Najnowsze</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted mb-3">
          <div className="spinner-border spinner-border-sm" aria-hidden="true" /> Ładowanie…
        </div>
      )}
      {!loading && !data.items.length && !error && <div className="alert alert-light text-center">Brak przepisów.</div>}

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3" data-testid="recipe-list">
        {data.items.map((r) => (
          <div key={r.id} className="col">
            <Link href={`/przepisy/${r.id}`} className="card recipe-tile h-100 text-decoration-none">
              <div className="card-body d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <h2 className="h6 fw-bold mb-0">{r.name}</h2>
                  <span className="badge rounded-pill kcal-badge text-nowrap">{r.kcal} kcal</span>
                </div>
                {r.description && <p className="small text-muted mb-0 mt-auto">{r.description}</p>}
              </div>
            </Link>
          </div>
        ))}
      </div>

      <nav className="d-flex justify-content-between align-items-center mt-4" aria-label="Stronicowanie">
        <button className="btn btn-outline-primary" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Poprzednia</button>
        <span className="text-muted">Strona {page} z {pages}</span>
        <button className="btn btn-outline-primary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Następna ›</button>
      </nav>
    </>
  );
}
