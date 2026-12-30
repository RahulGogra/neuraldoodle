"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useUser, type User } from "@/lib/session";

/** Sends signed-out visitors to sign in, then back. The API enforces access itself. */
export const RequireUser = ({ children }: { children: (user: User) => ReactNode }) => {
    const user = useUser();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (user === null) router.replace(`/auth?next=${encodeURIComponent(pathname)}`);
    }, [user, router, pathname]);

    return user ? children(user) : <p className="text-center text-gray-700">Loading…</p>;
};
