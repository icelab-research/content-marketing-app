import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { USERS, type User } from "../shared/library";

// a pretend login: anyone can sign in as anyone, without a password.
// swap these three functions for your real one, and the rest of the app works the same.
const COOKIE = "studio_user";

export function currentUser(): User | null {
  return USERS.find(({ id }) => id === getCookie(COOKIE)) ?? null;
}

export function signIn(userId: string) {
  if (!USERS.some(({ id }) => id === userId)) throw new Error("We don't know that person.");
  setCookie(COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: !import.meta.env.DEV,
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export function signOut() {
  deleteCookie(COOKIE, { path: "/" });
}
