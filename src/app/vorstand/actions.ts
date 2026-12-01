"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appSecret, withinRateLimit } from "@/lib/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_S,
  createSession,
  parseAccounts,
} from "@/lib/session";

export type LoginState = { error?: string };

// Wird geprüft, wenn es den Benutzer nicht gibt. So dauert die Antwort
// gleich lang und verrät nicht, welche Namen existieren.
const DUMMY_HASH = "$2b$12$ILPV9KngKN2I8qGdi9GmRePY0PRtYS7KG6ksPl6RC8S2lKZnvYeey";

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const name = String(formData.get("name") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  let user: string | null = null;
  try {
    const allowed = await withinRateLimit("login", Date.now(), {
      perHour: 10,
      perDay: 30,
    });
    if (!allowed) {
      return { error: "Zu viele Anmeldeversuche. Bitte versuchen Sie es später noch einmal." };
    }
    const hash = parseAccounts(process.env.VORSTAND_ACCOUNTS).get(name);
    const matches = await bcrypt.compare(password.slice(0, 200), hash ?? DUMMY_HASH);
    if (hash && matches) user = name;
  } catch (error) {
    console.error("login:", error instanceof Error ? error.message : "Fehler");
    return { error: "Die Anmeldung ist gerade nicht möglich. Bitte versuchen Sie es später noch einmal." };
  }
  if (!user) return { error: "Benutzername oder Passwort stimmen nicht." };

  (await cookies()).set(SESSION_COOKIE, createSession(appSecret(), user, Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/vorstand",
    maxAge: SESSION_MAX_AGE_S,
  });
  redirect("/vorstand");
}

export async function logout(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/vorstand" });
  redirect("/vorstand/login");
}
