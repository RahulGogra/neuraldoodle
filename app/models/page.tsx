import type { Metadata } from "next";
import { ModelLibrary } from "@/components/modelLibrary";
import { Page } from "@/components/page";

export const metadata: Metadata = { title: "Model library" };

export default function ModelsPage() {
    return (
        <Page title="Model library">
            <div className="mx-auto max-w-5xl px-4">
                <ModelLibrary scope="public" />
            </div>
        </Page>
    );
}
