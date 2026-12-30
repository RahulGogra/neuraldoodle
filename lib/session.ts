"use client";
import { useSyncExternalStore } from "react";

export interface User {
    id: string;
    name: string;
    role: string;
    email: string;
    createdAt?: string;
}

const CHANGE_EVENT = "session-change";

export const getToken = () => localStorage.getItem("token");

export function saveSession(token: string, user: User) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange); // Changes made in other tabs.
    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange);
        window.removeEventListener("storage", onChange);
    };
}

const readUser = () => (getToken() ? localStorage.getItem("user") : null);

/** The signed-in user, null when signed out, undefined until the browser has loaded. */
export function useUser(): User | null | undefined {
    const raw = useSyncExternalStore<string | null | undefined>(
        subscribe,
        readUser,
        () => undefined
    );
    if (!raw) return raw === undefined ? undefined : null;
    try {
        return JSON.parse(raw) as User;
    } catch {
        return null;
    }
}
