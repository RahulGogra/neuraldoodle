"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

/** Owns one camera stream and always releases it, including on unmount. */
export function useWebcam() {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    // Bumped on stop, so a permission prompt answered afterwards is ignored.
    const requestRef = useRef(0);
    const [isActive, setIsActive] = useState(false);

    const stop = useCallback(() => {
        requestRef.current++;
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setIsActive(false);
    }, []);

    const start = useCallback(async () => {
        const request = ++requestRef.current;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (request !== requestRef.current || !videoRef.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            streamRef.current = stream;
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
            setIsActive(true);
        } catch {
            if (request !== requestRef.current) return;
            stop();
            toast.error("Could not open the camera. Check that it is connected and allowed.");
        }
    }, [stop]);

    useEffect(() => stop, [stop]);

    return { videoRef, isActive, start, stop };
}
