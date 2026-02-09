import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { usersApi, type UserDetail, type RoleOption, type LocationOption } from "../api/client";

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "", isActive: true, roleId: "", locationIds: [] as string[] });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([usersApi.get(id), usersApi.roles(), usersApi.locations()])
      .then(([u, r, l]) => {
        if (cancelled) return;
        setUser(u);
        setRoles(r);
        setLocations(l);
        setForm({
          firstName: u.firstName,
          lastName: u.lastName,
          phone: u.phone ?? "",
          isActive: u.isActive,
          roleId: u.roleId,
          locationIds: u.locationAssignments?.map((a) => a.locationId) ?? [],
        });
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user) return;
    setSaving(true);
    setError(null);
    usersApi
      .update(id, {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        isActive: form.isActive,
        roleId: form.roleId || undefined,
        locationIds: form.locationIds,
      })
      .then((updated) => {
        setUser(updated);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false));
  };

  const toggleLocation = (locId: string) => {
    setForm((f) => ({
      ...f,
      locationIds: f.locationIds.includes(locId)
        ? f.locationIds.filter((x) => x !== locId)
        : [...f.locationIds, locId],
    }));
  };

  if (loading || !user) {
    return <div style={{ padding: 24 }}>{loading ? "Loading..." : "User not found."}</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/users" style={{ color: "#1a1a2e" }}>Back to users</Link>
      </div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>Edit user</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>{user.email}</p>
      {error && (
        <div style={{ padding: 12, marginBottom: 16, background: "#fee", color: "#c00", borderRadius: 4 }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>First name</label>
          <input
            value={form.firstName}
            onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Last name</label>
          <input
            value={form.lastName}
            onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Phone</label>
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Role</label>
          <select
            value={form.roleId}
            onChange={(e) => setForm((f) => ({ ...f, roleId: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          >
            <option value="">Select role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Locations</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {locations.map((loc) => (
              <label key={loc.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={form.locationIds.includes(loc.id)}
                  onChange={() => toggleLocation(loc.id)}
                />
                {loc.name}
              </label>
            ))}
          </div>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
          />
          Active
        </label>
        <button type="submit" disabled={saving} style={{ padding: "10px 20px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          {saving ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
}
