"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function RecipePicker({ title, onPick, onClose }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api(`/recipes?limit=30&sort=name&order=asc&q=${encodeURIComponent(q)}`);
        setItems(data.items);
        setError("");
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="modal-backdrop fade show" />
      <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Wybierz przepis" onClick={onClose}>
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <div>
                <h2 className="modal-title fs-5">Wybierz przepis</h2>
                <div className="small text-muted">{title}</div>
              </div>
              <button className="btn-close" onClick={onClose} aria-label="Zamknij" />
            </div>
            <div className="modal-body">
              <input
                className="form-control mb-3"
                type="search"
                placeholder="Szukaj przepisu…"
                aria-label="Szukaj przepisu"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                autoFocus
              />
              {error && <div className="alert alert-danger">{error}</div>}
              {loading && <div className="text-muted">Ładowanie…</div>}
              {!loading && !items.length && <div className="text-muted">Brak wyników.</div>}
              <div className="list-group">
                {items.map((r) => (
                  <button key={r.id} className="list-group-item list-group-item-action d-flex justify-content-between align-items-center" onClick={() => onPick(r)}>
                    <span>{r.name}</span>
                    <span className="badge rounded-pill kcal-badge ms-2 text-nowrap">{r.kcal} kcal</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
