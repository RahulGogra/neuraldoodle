/* eslint-disable @next/next/no-img-element -- the test image is a local object URL */
"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { errorMessage } from "@/lib/api";
import {
    createClassifier,
    loadImage,
    type Classifier,
    type Prediction,
} from "@/lib/ml/classifier";
import { useWebcam } from "@/lib/useWebcam";
import type { ModelFile } from "@/shared/modelFormat";
import { Button, buttonClass } from "./button";
import { Predictions } from "./prediction";

const PREDICTION_INTERVAL_MS = 300;

/** Tests a model on the webcam or on a single image. */
export const LivePrediction = ({ model }: { model: ModelFile }) => {
    const { videoRef, isActive, start, stop } = useWebcam();
    const [classifier, setClassifier] = useState<Classifier | null>(null);
    const [predictions, setPredictions] = useState<Prediction[]>([]);
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    useEffect(() => {
        const next = createClassifier(model);
        setClassifier(next);
        setPredictions([]);
        setImageUrl(null);
        return () => next.dispose(); // Free the tensors held in GPU memory.
    }, [model]);

    useEffect(() => {
        if (!imageUrl) return;
        return () => URL.revokeObjectURL(imageUrl);
    }, [imageUrl]);

    useEffect(() => {
        if (!isActive || !classifier) return;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout>;
        // Schedule the next frame only once this one is done, so that slow
        // devices do not build up a queue of predictions.
        const tick = async () => {
            try {
                const result = await classifier.predict(videoRef.current!);
                if (cancelled) return;
                setPredictions(result);
                timer = setTimeout(tick, PREDICTION_INTERVAL_MS);
            } catch (error) {
                if (cancelled) return;
                toast.error(errorMessage(error));
                stop();
            }
        };
        tick();
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [isActive, classifier, stop, videoRef]);

    const testImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || !classifier) return;
        stop();
        const url = URL.createObjectURL(file);
        setImageUrl(url);
        setPredictions([]);
        try {
            setPredictions(await classifier.predict(await loadImage(url)));
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const toggleCamera = () => {
        setImageUrl(null);
        setPredictions([]);
        if (isActive) stop();
        else start();
    };

    return (
        <section className="rounded-lg border border-[#9ACBD0] bg-white p-5 shadow">
            <h2 className="text-xl font-semibold text-[#006A71]">Test the model</h2>
            <div className="mt-3 flex flex-wrap gap-3">
                <Button onClick={toggleCamera} variant={isActive ? "danger" : "primary"}>
                    {isActive ? "Stop camera" : "Use camera"}
                </Button>
                <label
                    className={`${buttonClass("secondary")} focus-within:ring-2 focus-within:ring-[#48A6A7]`}
                >
                    Test an image
                    <input type="file" accept="image/*" className="sr-only" onChange={testImage} />
                </label>
            </div>
            <video
                ref={videoRef}
                playsInline
                muted
                className={`mt-4 w-full rounded-lg ${isActive ? "" : "hidden"}`}
            />
            {imageUrl && (
                <img
                    src={imageUrl}
                    alt="Being classified"
                    className="mt-4 max-h-64 w-full rounded-lg object-contain"
                />
            )}
            <div className="mt-4" aria-live="polite">
                {predictions.length > 0 ? (
                    <Predictions predictions={predictions} />
                ) : (
                    <p className="text-sm text-gray-600">
                        {isActive || imageUrl
                            ? "Analysing…"
                            : "Use your camera or choose an image to see predictions."}
                    </p>
                )}
            </div>
        </section>
    );
};
