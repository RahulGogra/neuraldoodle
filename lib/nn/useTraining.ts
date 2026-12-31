"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dataset } from "./dataset";
import type { Network } from "./network";
import { createNetwork, type TrainingConfig } from "./trainer";
import type { Progress, ToWorker } from "./worker";

export type TrainingStatus = "idle" | "training" | "paused" | "done" | "diverged" | "failed";
export type HistoryPoint = Pick<Progress, "epochs" | "train" | "test">;

interface Run {
    config: TrainingConfig;
    history: HistoryPoint[];
    parameters: Float64Array[] | null;
}

/** Runs one training session at a time in a Web Worker. */
export function useTraining() {
    const workerRef = useRef<Worker | null>(null);
    const [status, setStatus] = useState<TrainingStatus>("idle");
    const [run, setRun] = useState<Run | null>(null);

    const stop = useCallback(() => {
        if (workerRef.current) workerRef.current.onmessage = null;
        workerRef.current?.terminate();
        workerRef.current = null;
    }, []);

    useEffect(() => stop, [stop]);

    const reset = useCallback(() => {
        stop();
        setRun(null);
        setStatus("idle");
    }, [stop]);

    const start = useCallback(
        (config: TrainingConfig, train: Dataset, test: Dataset | null, epochs: number) => {
            stop();
            const worker = new Worker(new URL("./worker.ts", import.meta.url));
            workerRef.current = worker;
            worker.onmessage = ({ data }: MessageEvent<Progress>) => {
                const { parameters, status, ...point } = data;
                setRun((prev) => prev && { ...prev, parameters, history: [...prev.history, point] });
                if (status !== "training") setStatus(status);
            };
            worker.onerror = () => setStatus("failed");
            worker.postMessage({ type: "start", config, train, test, epochs } satisfies ToWorker);
            setRun({ config, history: [], parameters: null });
            setStatus("training");
        },
        [stop]
    );

    const send = (type: "pause" | "resume") => {
        workerRef.current?.postMessage({ type } satisfies ToWorker);
        setStatus(type === "pause" ? "paused" : "training");
    };

    /** The network as of the latest report, rebuilt here to predict on this thread. */
    const network = useMemo<Network | null>(() => {
        if (!run?.parameters) return null;
        const copy = createNetwork(run.config);
        copy.parameters().forEach((p, n) => p.set(run.parameters![n]));
        return copy;
    }, [run?.config, run?.parameters]);

    return {
        status,
        history: run?.history ?? [],
        network,
        start,
        pause: () => send("pause"),
        resume: () => send("resume"),
        reset,
    };
}
