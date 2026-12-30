import type { ModelFile } from "@/shared/modelFormat";
import { clearSession, getToken, type User } from "./session";

export interface ModelSummary {
    _id: string;
    name: string;
    isPublic: boolean;
    /** Missing on models uploaded before summaries were stored. */
    classes?: { label: string; samples: number }[];
    createdBy: { _id: string; name: string } | null;
    createdAt: string;
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const token = getToken();
    let res: Response;
    try {
        res = await fetch(`${process.env.NEXT_PUBLIC_URL}${path}`, {
            method,
            headers: {
                ...(body !== undefined && { "Content-Type": "application/json" }),
                ...(token && { Authorization: `Bearer ${token}` }),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new Error("Could not reach the server. Please try again.");
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
        if (res.status === 401 && token) clearSession();
        throw new Error(data?.error ?? "Something went wrong. Please try again.");
    }
    return data as T;
}

type Session = { token: string; user: User };

export const api = {
    login: (body: { email: string; password: string }) =>
        request<Session>("/login", "POST", body),
    signup: (body: { name: string; role: string; email: string; password: string }) =>
        request<Session>("/signup", "POST", body),
    publicModels: () => request<ModelSummary[]>("/model/all"),
    myModels: () => request<ModelSummary[]>("/model/my"),
    model: (id: string) =>
        request<{ name: string; modelJson: unknown }>(`/model/${encodeURIComponent(id)}`),
    uploadModel: (body: { name: string; isPublic: boolean; modelJson: ModelFile }) =>
        request<{ id: string }>("/model/upload", "POST", body),
    setVisibility: (id: string, isPublic: boolean) =>
        request<{ isPublic: boolean }>(`/model/${id}`, "PATCH", { isPublic }),
    deleteModel: (id: string) => request<void>(`/model/${id}`, "DELETE"),
};

export const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "Something went wrong. Please try again.";
