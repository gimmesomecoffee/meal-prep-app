"use client";

import { useEffect, useState } from "react";
import { addDays, api, mondayOf, toISO } from "@/lib/client";

const fmt = (n) => (Number.isInteger(n) ? n : Math.round(n * 10) / 10);

export default function ShoppingPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [items, setItems] = useState([]);
  const [checked, setChecked] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const monday = mondayOf(new Date());
    setFrom(toISO(monday));
    setTo(toISO(addDays(monday, 6)));
    try {
      setChecked(JSON.parse(localStorage.getItem("shopping-checked") || "{}"));
    } catch {
      setChecked({});
    }
  }, []);

  useEffect(() => {
    if (!from || !to) return;
    setLoading(true);
    api(`/shopping?from=${from}&to=${to}`)
      .then((d) => { setItems(d.items); setError(""); })
      .catch((e) => setError(e.fields?.range || e.message))
      .finally(() => setLoading(false));
  }, [from, to]);

  function toggle(key) {
    const next = { ...checked, [key]: !checked[key] };
    setChecked(next);
    localStorage.setItem("shopping-checked", JSON.stringify(next));
  }

  const done = items.filter((i) => checked[`${i.name}|${i.unit}`]).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Lista zakupów</h1>
          <div className="text-muted">Składniki z zaplanowanych posiłków, zsumowane</div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <div className="card">
            <div className="card-body">
              <h2 className="h6 fw-bold mb-3">Zakres dat</h2>
              <div className="mb-3">
                <label htmlFor="from" className="form-label small mb-1">Od</label>
                <input id="from" type="date" className="form-control" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div className="mb-3">
                <label htmlFor="to" className="form-label small mb-1">Do</label>
                <input id="to" type="date" className="form-control" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              {items.length > 0 && (
                <>
                  <div className="d-flex justify-content-between small mb-1">
                    <span>Kupione</span>
                    <span>{done} z {items.length}</span>
                  </div>
                  <div className="progress" role="progressbar" aria-label="Postęp zakupów" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="progress-bar" style={{ width: `${pct}%`, background: "var(--mp-accent)" }} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-8">
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {loading && (
            <div className="d-flex align-items-center gap-2 text-muted mb-3">
              <div className="spinner-border spinner-border-sm" aria-hidden="true" /> Ładowanie…
            </div>
          )}
          {!loading && !error && !items.length && (
            <div className="alert alert-light">Brak składników w wybranym zakresie. Zaplanuj posiłki w zakładce Plan.</div>
          )}

          <div className="card">
            <ul className="list-group list-group-flush" data-testid="shopping-list">
              {items.map((i) => {
                const key = `${i.name}|${i.unit}`;
                return (
                  <li key={key} className="list-group-item py-2">
                    <div className="form-check mb-0">
                      <input className="form-check-input" type="checkbox" id={key} checked={!!checked[key]} onChange={() => toggle(key)} />
                      <label className={`form-check-label d-flex justify-content-between ${checked[key] ? "text-decoration-line-through text-muted" : ""}`} htmlFor={key}>
                        <span className="cap-first">{i.name}</span>
                        <span className="fw-semibold">{fmt(i.amount)} {i.unit}</span>
                      </label>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
