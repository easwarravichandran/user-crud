"use client";

import { useState } from "react";
import { reloadTo } from "@/lib/navigation";

type User = {
  id: number;
  name: string;
  email: string;
};

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

const labelClass = "mb-1.5 block text-xs font-medium text-slate-700";

export default function UsersManager({
  currentUser,
  initialUsers,
}: {
  currentUser: User;
  initialUsers: User[];
}) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // READ: get the latest list of users from the API
  async function loadUsers() {
    const res = await fetch("/api/users");

    // Session expired? Back to the login page
    if (res.status === 401) {
      reloadTo("/login");
      return;
    }

    const data = await res.json();
    setUsers(data);
  }

  // CREATE or UPDATE, depending on whether we are editing
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const url = editId ? `/api/users/${editId}` : "/api/users";
    const method = editId ? "PUT" : "POST";

    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong. Try again.");
      return;
    }

    // Clear the form and refresh the list
    clearForm();
    loadUsers();
  }

  function clearForm() {
    setEditId(null);
    setName("");
    setEmail("");
    setPassword("");
    setError("");
  }

  // Fill the form with the user's data so it can be edited
  function startEdit(user: User) {
    setEditId(user.id);
    setName(user.name);
    setEmail(user.email);
    setPassword("");
    setError("");
  }

  // DELETE a user
  async function handleDelete(id: number) {
    if (id === currentUser.id) {
      const ok = window.confirm("Delete your own account? You will be logged out.");
      if (!ok) return;
    }

    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));

    // You deleted yourself: go to the login page
    if (data.selfDeleted) {
      reloadTo("/login");
      return;
    }

    if (editId === id) clearForm();
    loadUsers();
  }

  // Log out, then load the login page from scratch so nothing from the
  // old session (form values, user list) is left in the browser
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    reloadTo("/login");
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Users
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit and delete users.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <p className="hidden text-right text-xs text-slate-500 sm:block">
            Signed in as
            <span className="block font-medium text-slate-900">
              {currentUser.email}
            </span>
          </p>
          <button
            onClick={handleLogout}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Add / Edit form */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">
          {editId ? "Edit user" : "Add user"}
        </h2>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label htmlFor="name" className={labelClass}>
              Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="Enter name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex-1">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex-1">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder={editId ? "Leave blank to keep" : "At least 8 characters"}
              required={!editId}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {editId ? "Update" : "Create"}
            </button>
            {editId && (
              <button
                type="button"
                onClick={clearForm}
                className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
      </section>

      {/* User list */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">User list</h2>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600">
            {users.length} {users.length === 1 ? "user" : "users"}
          </span>
        </div>

        {users.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No users yet. Add one above.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {users.map((user) => (
              <li
                key={user.id}
                className={`flex items-center justify-between gap-3 px-5 py-3 ${
                  editId === user.id ? "bg-blue-50/50" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                      {user.id === currentUser.id && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          (you)
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => startEdit(user)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="h-8 rounded-lg bg-red-50 px-3 text-sm font-medium text-red-600 hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
