"use client";

import { ModelLibrary } from "@/components/modelLibrary";
import { Page } from "@/components/page";
import { RequireUser } from "@/components/requireUser";

export default function MyModelsPage() {
    return (
        <Page title="My models">
            <div className="mx-auto max-w-5xl px-4">
                <RequireUser>{() => <ModelLibrary scope="mine" />}</RequireUser>
            </div>
        </Page>
    );
}
