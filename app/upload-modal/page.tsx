"use client";

import { useState } from "react";
import { ModelFilePicker } from "@/components/modelFilePicker";
import { Page } from "@/components/page";
import { RequireUser } from "@/components/requireUser";
import { SaveModel } from "@/components/saveModel";
import type { ModelFile } from "@/shared/modelFormat";

export default function UploadPage() {
    const [file, setFile] = useState<{ model: ModelFile; name: string } | null>(null);

    return (
        <Page title="Upload a model">
            <div className="mx-auto max-w-2xl space-y-6 px-4">
                <RequireUser>
                    {() => (
                        <>
                            <ModelFilePicker onLoad={(model, name) => setFile({ model, name })} />
                            {file && (
                                <>
                                    <p className="text-gray-800">
                                        <strong>{file.name}</strong> recognises{" "}
                                        {file.model.classes.map((cls) => cls.label).join(", ")}.
                                    </p>
                                    <SaveModel model={file.model} />
                                </>
                            )}
                        </>
                    )}
                </RequireUser>
            </div>
        </Page>
    );
}
