import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { usersApi, type UserListItem } from "../api/client";

export default function UsersListPage() {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 });
  const [search, setSearch] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    usersApi
      .list({ search: search || undefined, includeInactive, page: pagination.page, limit: pagination.limit })
      .then((data) => {
        if (!cancelled) {
          setUsers(data.users);
          setPagination((p) => ({ ...p, ...data.pagination }));
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [search, includeInactive, pagination.page, pagination.limit]);

  return (
    <div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>Users</h1>
      <div style={{ marginBottom: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <input
          type="search"
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: "8px 12px", width: 260, border: "1px solid #ccc", borderRadius: 4 }}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
          />
          Include inactive
        </label>
        <Link
          to="/users/new"
          style={{
            padding: "8px 16px",
            background: "#1a1a2e",
            color: "#fff",
            textDecoration: "none",
            borderRadius: 4,
            fontSize: 14,
          }}
        >
          Add user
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
                <th style={{ padding: 10 }}>Email</th>
                <th style={{ padding: 10 }}>Role</th>
                <th style={{ padding: 10 }}>Status</th>
                <th style={{ padding: 10 }}></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: 10 }}>
                    {u.firstName} {u.lastName}
                  </td>
                  <td style={{ padding: 10 }}>{u.email}</td>
                  <td style={{ padding: 10 }}>{u.role?.name ?? "—"}</td>
                  <td style={{ padding: 10 }}>
                    {u.isActive ? (
                      <span style={{ color: "green" }}>Active</span>
                    ) : (
                      <span style={{ color: "#888" }}>Inactive</span>
                    )}
                  </td>
                  <td style={{ padding: 10 }}>
                    <Link to={`/users/${u.id}`} style={{ color: "#1a1a2e" }}>
                      Edit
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
