
import { useEffect, useRef, useState } from "react";

import {
    FaceLandmarker,
    FilesetResolver
} from "@mediapipe/tasks-vision";

import {
    Camera,
    CameraOff,
    CheckCircle,
    AlertTriangle
} from "lucide-react";


export default function CameraMonitor() {

    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const modelRef = useRef(null);
    const animationRef = useRef(null);
    const generationRef = useRef(0);

    const [active, setActive] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [status, setStatus] = useState({
        message: "Camera inactive",
        level: "neutral"
    });


    // ==========================================
    // 1. RELEASE CAMERA AND MODEL
    // ==========================================

    function releaseResources() {

        generationRef.current += 1;

        cancelAnimationFrame(animationRef.current);

        streamRef.current?.getTracks().forEach(
            track => track.stop()
        );

        streamRef.current = null;

        modelRef.current?.close();
        modelRef.current = null;

        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
    }


    function stopCamera() {

        releaseResources();

        setActive(false);
        setLoading(false);

        setStatus({
            message: "Camera inactive",
            level: "neutral"
        });
    }


    // Release resources when leaving interview

    useEffect(() => {

        return () => releaseResources();

    }, []);


    // ==========================================
    // 2. ANALYZE FACE POSITION
    // ==========================================

    function analyzeFace(result) {

        const faces = result.faceLandmarks || [];

        if (faces.length === 0) {

            return {
                message: "Face not visible",
                level: "danger"
            };
        }

        if (faces.length > 1) {

            return {
                message: "Multiple faces detected",
                level: "warning"
            };
        }

        const landmarks = faces[0];

        const nose = landmarks[1];
        const leftCheek = landmarks[234];
        const rightCheek = landmarks[454];

        const forehead = landmarks[10];
        const chin = landmarks[152];

        const centerX =
            (leftCheek.x + rightCheek.x) / 2;

        const centerY =
            (forehead.y + chin.y) / 2;

        const faceWidth = Math.abs(
            rightCheek.x - leftCheek.x
        );


        // Check horizontal position

        if (centerX < 0.30 || centerX > 0.70) {

            return {
                message: "Move toward the center",
                level: "warning"
            };
        }


        // Check vertical position

        if (centerY < 0.25 || centerY > 0.75) {

            return {
                message: "Adjust your vertical position",
                level: "warning"
            };
        }


        // Check distance from camera

        if (faceWidth < 0.15) {

            return {
                message: "Move slightly closer",
                level: "warning"
            };
        }

        if (faceWidth > 0.75) {

            return {
                message: "Move slightly farther away",
                level: "warning"
            };
        }


        // Approximate sideways head positioning

        const leftDistance = Math.abs(
            nose.x - leftCheek.x
        );

        const rightDistance = Math.abs(
            rightCheek.x - nose.x
        );

        const asymmetry =
            Math.abs(leftDistance - rightDistance) /
            Math.max(leftDistance + rightDistance, 0.001);

        if (asymmetry > 0.38) {

            return {
                message: "Try facing the camera",
                level: "warning"
            };
        }


        return {
            message: "Face positioned correctly",
            level: "success"
        };
    }


    // ==========================================
    // 3. REAL-TIME CAMERA PROCESSING
    // ==========================================

    function startDetection(generation) {

        let lastFrameTime = -1;
        let lastDetection = 0;

        function detect(now) {

            if (generation !== generationRef.current) {
                return;
            }

            const video = videoRef.current;
            const model = modelRef.current;

            if (
                video &&
                model &&
                video.readyState >= 2 &&
                video.currentTime !== lastFrameTime &&
                now - lastDetection >= 150
            ) {

                lastFrameTime = video.currentTime;
                lastDetection = now;

                try {

                    const result = model.detectForVideo(
                        video,
                        now
                    );

                    const nextStatus = analyzeFace(result);

                    setStatus(previous =>
                        previous.message === nextStatus.message
                            ? previous
                            : nextStatus
                    );

                } catch (e) {

                    setError(
                        "Face detection failed: " + e.message
                    );

                    stopCamera();
                    return;
                }
            }

            animationRef.current =
                requestAnimationFrame(detect);
        }

        animationRef.current =
            requestAnimationFrame(detect);
    }


    // ==========================================
    // 4. START CAMERA AND LOAD MEDIAPIPE
    // ==========================================

    async function startCamera() {

        if (loading || active) return;

        setLoading(true);
        setError("");

        const generation = ++generationRef.current;

        try {

            if (!navigator.mediaDevices?.getUserMedia) {
                throw new Error(
                    "Camera access is unavailable."
                );
            }

            const stream =
                await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                        facingMode: "user"
                    },
                    audio: false
                });

            if (generation !== generationRef.current) {

                stream.getTracks().forEach(
                    track => track.stop()
                );

                return;
            }

            streamRef.current = stream;

            videoRef.current.srcObject = stream;

            await videoRef.current.play();

            setStatus({
                message: "Loading face detection model...",
                level: "neutral"
            });

            const vision =
                await FilesetResolver.forVisionTasks(
                    "/wasm"
                );

            if (generation !== generationRef.current) {
                return;
            }

            const model =
                await FaceLandmarker.createFromOptions(
                    vision,
                    {
                        baseOptions: {
                            modelAssetPath:
                                "/models/face_landmarker.task",
                            delegate: "CPU"
                        },

                        runningMode: "VIDEO",

                        numFaces: 2,

                        minFaceDetectionConfidence: 0.5,

                        minFacePresenceConfidence: 0.5,

                        minTrackingConfidence: 0.5
                    }
                );

            if (generation !== generationRef.current) {

                model.close();
                return;
            }

            modelRef.current = model;

            setActive(true);

            startDetection(generation);

        } catch (e) {

            if (generation === generationRef.current) {

                setError(
                    "Camera initialization failed: " + e.message
                );

                stopCamera();
            }

        } finally {

            if (generation === generationRef.current) {
                setLoading(false);
            }
        }
    }


    // ==========================================
    // 5. CAMERA USER INTERFACE
    // ==========================================

    return (

        <section className="card camera-panel">

            <h2>
                <Camera size={22} />
                Camera Monitor
            </h2>

            <div className="camera-preview">

                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    style={{
                        visibility:
                            active || loading
                                ? "visible"
                                : "hidden"
                    }}
                />

                {!active && !loading && (

                    <div className="camera-placeholder">
                        <CameraOff size={45} />
                        <p>Camera is inactive</p>
                    </div>
                )}

            </div>

            <div className={
                `camera-status ${status.level}`
            }>

                {status.level === "success"
                    ? <CheckCircle size={19} />
                    : <AlertTriangle size={19} />}

                {status.message}

            </div>

            {error && (
                <p className="error">{error}</p>
            )}

            <div className="actions">

                <button
                    type="button"
                    className={
                        active ? "btn danger" : "btn"
                    }
                    onClick={
                        active || loading
                            ? stopCamera
                            : startCamera
                    }
                >

                    {active || loading
                        ? <CameraOff size={18} />
                        : <Camera size={18} />}

                    {loading
                        ? "Cancel Camera Setup"
                        : active
                            ? "Stop Camera"
                            : "Enable Camera"}

                </button>

            </div>

            <small className="muted">

                Camera processing runs locally.
                No video is recorded or uploaded.
                Positioning feedback does not affect
                your interview score.

            </small>

        </section>
    );
}
