"use client";

import { useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
  email: string;
};

export default function Home() {
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // READ: get all users from the API
  async function loadUsers() {
    const res = await fetch("/api/users");
    const data = await res.json();
    setUsers(data);
  }

  // Load users once when the page opens
  useEffect(() => {
    loadUsers();
  }, []);

  // CREATE or UPDATE, depending on whether we are editing
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const url = editId ? `/api/users/${editId}` : "/api/users";
    const method = editId ? "PUT" : "POST";

    const res = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
      return;
    }

    // Clear the form and refresh the list
    setName("");
    setEmail("");
    setEditId(null);
    loadUsers();
  }

  // Fill the form with the user's data so it can be edited
  function startEdit(user: User) {
    setEditId(user.id);
    setName(user.name);
    setEmail(user.email);
  }

  // Cancel editing and clear the form
  function cancelEdit() {
    setEditId(null);
    setName("");
    setEmail("");
  }

  // DELETE a user
  async function handleDelete(id: number) {
    await fetch(`/api/users/${id}`, { method: "DELETE" });
    loadUsers();
  }

  return (
    <div>
      <h1>Users</h1>

      <h2>{editId ? "Edit User" : "Add User"}</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit">{editId ? "Update" : "Create"}</button>
        {editId && (
          <button type="button" onClick={cancelEdit}>
            Cancel
          </button>
        )}
      </form>

      {error && <p>{error}</p>}

      <h2>User List</h2>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.name} - {user.email}{" "}
            <button onClick={() => startEdit(user)}>Edit</button>{" "}
            <button onClick={() => handleDelete(user.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}