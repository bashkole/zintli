import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { shoppingListsApi, type ShoppingListListItem } from "../api/client";

export default function ShoppingListListPage() {
  const [lists, setLists] = useState<ShoppingListListItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    shoppingListsApi
      .list({ page: pagination.page, limit: pagination.limit })
      .then((data) => {
        if (!cancelled) {
          setLists(data.shoppingLists);
          setPagination((p) => ({ ...p, ...data.pagination }));
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [pagination.page, pagination.limit]);

  return (
    <div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>Shopping lists</h1>
      <div style={{ marginBottom: 16 }}>
        <Link
          to="/shopping/new"
          style={{
            padding: "8px 16px",
            background: "#1a1a2e",
            color: "#fff",
            textDecoration: "none",
            borderRadius: 4,
            fontSize: 14,
          }}
        >
          New list
        </Link>
      </div>
      {error && (
        <div style={{ padding: 12, marginBottom: 16, background: "#fee", color: "#c00", borderRadius: 4 }}>
          {error}
        </div>
      )}
      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #eee", textAlign: "left" }}>
                <th style={{ padding: 10 }}>Name</th>
                <th style={{ padding: 10 }}>Created</th>
                <th style={{ padding: 10 }}></th>
              </tr>
            </thead>
            <tbody>
              {lists.map((sl) => (
                <tr key={sl.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: 10 }}>{sl.name}</td>
                  <td style={{ padding: 10 }}>{sl.createdAt ? new Date(sl.createdAt).toLocaleDateString() : "—"}</td>
                  <td style={{ padding: 10 }}>
                    <Link to={`/shopping/${sl.id}`} style={{ color: "#1a1a2e" }}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pagination.pages > 1 && (
            <div style={{ marginTop: 16, display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
