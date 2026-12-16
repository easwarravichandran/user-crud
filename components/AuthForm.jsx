"use client";

import { useState } from "react";
import { reloadTo } from "@/lib/navigation";
import Link from "next/link";
import { firstError, loginSchema, PASSWORD_HINT, signupSchema } from "@/lib/validation";

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

const labelClass = "mb-1.5 block text-xs font-medium text-slate-700";

export default function AuthForm({ mode }) {
  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    // Check the form with zod first, so mistakes show up instantly
    const schema = isSignup ? signupSchema : loginSchema;
    const result = schema.safeParse(isSignup ? { name, email, password } : { email, password });
    if (!result.success) {
      setError(firstError(result.error));
      return;
    }

    setSubmitting(true);

    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result.data),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Something went wrong. Try again.");
      setSubmitting(false);
      return;
    }

    // Success: clear the form, then load the users page from scratch.
    // A full page load makes sure no old form values or user data stay behind.
    setName("");
    setEmail("");
    setPassword("");
    setSubmitting(false);
    reloadTo("/");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-6 py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {isSignup ? "Create your account" : "Log in"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSignup
            ? "Sign up with your email and a password."
            : "Enter your email and password to continue."}
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {isSignup && (
            <div>
              <label htmlFor="name" className={labelClass}>
                Name
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                placeholder="Enter name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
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
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "Create a password" : "Enter password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            {isSignup && (
              <p className="mt-1.5 text-xs text-slate-500">{PASSWORD_HINT}</p>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            {isSignup ? "Sign up" : "Log in"}
          </button>
        </form>
      </section>

      <p className="mt-4 text-center text-sm text-slate-500">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="font-medium text-blue-600 hover:text-blue-700"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
