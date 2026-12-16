"use client";

import { useRef, useState } from "react";
import { reloadTo } from "@/lib/navigation";
import { can, ROLE_LABELS, ROLES } from "@/lib/permissions";
import {
  createUserSchema,
  firstError,
  PASSWORD_HINT,
  updateUserSchema,
} from "@/lib/validation";

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

const labelClass = "mb-1.5 block text-xs font-medium text-slate-700";

// Small coloured label for each role
const ROLE_BADGE = {
  ADMIN: "border-blue-100 bg-blue-50 text-blue-700",
  EDITOR: "border-amber-100 bg-amber-50 text-amber-700",
  VIEWER: "border-slate-200 bg-slate-50 text-slate-600",
};

// The line under the page title changes with the role
const SUBTITLE = {
  ADMIN: "Create, edit and delete users.",
  EDITOR: "View and edit users.",
  VIEWER: "View users.",
};

export default function UsersManager({ currentUser, initialUsers }) {
  const [users, setUsers] = useState(initialUsers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("VIEWER");
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  // For the "are you sure?" pop-up
  const dialogRef = useRef(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  // What is the logged-in person allowed to do?
  const canCreate = can(currentUser.role, "create");
  const canEdit = can(currentUser.role, "edit");
  const canDelete = can(currentUser.role, "delete");
  const canChangeRole = can(currentUser.role, "changeRole");

  // Editors can edit users, but not admin accounts (only admins can)
  function canEditUser(user) {
    return canEdit && (currentUser.role === "ADMIN" || user.role !== "ADMIN");
  }

  // The form is for adding (admins) and for editing (admins and editors)
  const showForm = canCreate || editId !== null;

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
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    // Check the form with zod first, so mistakes show up instantly.
    // (The server checks again, because that is the real protection.)
    const input = { name, email, password };
    if (canChangeRole) input.role = role;

    const schema = editId ? updateUserSchema : createUserSchema;
    const result = schema.safeParse(input);
    if (!result.success) {
      setError(firstError(result.error));
      return;
    }

    const url = editId ? `/api/users/${editId}` : "/api/users";
    const method = editId ? "PUT" : "POST";

    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result.data),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong. Try again.");
      return;
    }

    // If you edited your own account, reload so your name and role are fresh
    const editedSelf = editId === currentUser.id;

    clearForm();
    if (editedSelf) {
      reloadTo("/");
      return;
    }
    loadUsers();
  }

  function clearForm() {
    setEditId(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("VIEWER");
    setError("");
  }

  // Fill the form with the user's data so it can be edited
  function startEdit(user) {
    setEditId(user.id);
    setName(user.name);
    setEmail(user.email);
    setPassword("");
    setRole(user.role);
    setError("");
  }

  // DELETE step 1: open the "are you sure?" pop-up
  function askDelete(user) {
    setDeleteError("");
    setUserToDelete(user);
    dialogRef.current.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  // DELETE step 2: the user clicked "Delete" in the pop-up
  async function confirmDelete() {
    if (!userToDelete) return;

    setDeleting(true);
    setDeleteError("");

    const res = await fetch(`/api/users/${userToDelete.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    setDeleting(false);

    if (!res.ok) {
      setDeleteError(data.error || "Could not delete the user.");
      return;
    }

    // You deleted yourself: go to the login page
    if (data.selfDeleted) {
      reloadTo("/login");
      return;
    }

    if (editId === userToDelete.id) clearForm();
    closeDialog();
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
            {SUBTITLE[currentUser.role]}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right text-xs text-slate-500 sm:block">
            <p>Signed in as</p>
            <p className="font-medium text-slate-900">{currentUser.email}</p>
          </div>
          <span
            className={`hidden rounded-full border px-2 py-0.5 text-xs font-medium sm:inline ${ROLE_BADGE[currentUser.role]}`}
          >
            {ROLE_LABELS[currentUser.role]}
          </span>
          <button
            onClick={handleLogout}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Add / Edit form (viewers never see it) */}
      {showForm && (
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            {editId ? "Edit user" : "Add user"}
          </h2>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid gap-3 sm:grid-cols-2"
          >
            <div>
              <label htmlFor="name" className={labelClass}>
                Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Enter name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder={editId ? "Leave blank to keep" : "Create a password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                {editId ? "Leave blank to keep the current password. " : ""}
                {PASSWORD_HINT}
              </p>
            </div>

            {/* Only admins can choose a role */}
            {canChangeRole && (
              <div>
                <label htmlFor="role" className={labelClass}>
                  Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2 sm:col-span-2">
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
      )}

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
            {canCreate ? "No users yet. Add one above." : "No users yet."}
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
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span className="truncate">{user.name}</span>
                      {user.id === currentUser.id && (
                        <span className="text-xs font-normal text-slate-400">
                          (you)
                        </span>
                      )}
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${ROLE_BADGE[user.role]}`}
                      >
                        {ROLE_LABELS[user.role]}
                      </span>
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  {canEditUser(user) && (
                    <button
                      onClick={() => startEdit(user)}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => askDelete(user)}
                      className="h-8 rounded-lg bg-red-50 px-3 text-sm font-medium text-red-600 hover:bg-red-100"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* "Are you sure?" pop-up for deleting. Esc or a click outside closes it. */}
      <dialog
        ref={dialogRef}
        aria-labelledby="delete-title"
        onClose={() => {
          setUserToDelete(null);
          setDeleteError("");
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDialog();
        }}
        className="m-auto w-full max-w-sm rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-lg backdrop:bg-slate-900/40"
      >
        <div className="p-5">
          <h2 id="delete-title" className="text-base font-semibold text-slate-900">
            Delete user?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            You are about to delete{" "}
            <span className="font-medium text-slate-900">{userToDelete?.name}</span>{" "}
            ({userToDelete?.email}). This can&apos;t be undone.
          </p>

          {userToDelete?.id === currentUser.id && (
            <p className="mt-2 text-sm text-red-600">
              This is your own account. You will be logged out.
            </p>
          )}

          {deleteError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {deleteError}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="h-9 rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
