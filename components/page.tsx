import type { ReactNode } from "react";
import Navbar from "@/utils/navbar";

/** Navbar and background shared by the app pages. */
export const Page = ({ title, children }: { title?: string; children: ReactNode }) => (
    <>
        <Navbar />
        <main className="min-h-screen bg-[#F2EFE7] pb-16 pt-28">
            {title && (
                <h1 className="mb-8 px-4 text-center text-3xl font-bold text-[#006A71]">{title}</h1>
            )}
            {children}
        </main>
    </>
);
