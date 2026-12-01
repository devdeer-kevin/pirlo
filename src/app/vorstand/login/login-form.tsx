"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="card mt-6 space-y-5">
      {state.error && (
        <p
          role="alert"
          className="rounded-r-xl border-l-4 border-danger bg-danger/5 px-4 py-3 font-bold text-danger"
        >
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="name" className="field-label">
          Benutzername
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className="text-input mt-2 w-full"
        />
      </div>
      <div>
        <label htmlFor="password" className="field-label">
          Passwort
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="text-input mt-2 w-full"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn-primary disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Anmeldung läuft" : "Anmelden"}
      </button>
    </form>
  );
}
