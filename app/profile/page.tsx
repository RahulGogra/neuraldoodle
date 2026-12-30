"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonClass } from "@/components/button";
import { Page } from "@/components/page";
import { RequireUser } from "@/components/requireUser";
import { clearSession } from "@/lib/session";

export default function ProfilePage() {
    const router = useRouter();

    const logout = () => {
        router.push("/");
        clearSession();
    };

    return (
        <Page>
            <div className="mx-auto max-w-2xl px-4">
                <RequireUser>
                    {(user) => (
                        <div className="rounded-2xl border-2 border-[#9ACBD0] bg-white p-6 shadow-xl">
                            <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
                                <Image
                                    src="/profile.jpg"
                                    alt=""
                                    width={128}
                                    height={128}
                                    className="h-32 w-32 rounded-full border-4 border-[#48A6A7] object-cover"
                                />
                                <div className="min-w-0">
                                    <h1 className="text-2xl font-bold text-[#006A71]">{user.name}</h1>
                                    <p className="break-words text-gray-700">{user.email}</p>
                                    {user.role && (
                                        <p className="mt-2 inline-block rounded-full bg-[#F2EFE7] px-3 py-1 text-xs text-[#006A71]">
                                            {user.role}
                                        </p>
                                    )}
                                    {user.createdAt && (
                                        <p className="mt-2 text-sm text-gray-600">
                                            Joined {new Date(user.createdAt).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="mt-6 flex flex-wrap gap-3">
                                <Link href="/models/my" className={buttonClass()}>
                                    My models
                                </Link>
                                <Link href="/upload-modal" className={buttonClass("secondary")}>
                                    Upload a model
                                </Link>
                                <Button variant="secondary" onClick={logout}>
                                    Log out
                                </Button>
                            </div>
                        </div>
                    )}
                </RequireUser>
            </div>
        </Page>
    );
}
