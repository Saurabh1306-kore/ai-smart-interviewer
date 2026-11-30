import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Alert } from "./ui";
import "./communication.css";
import { saveObservation } from "./performanceStore";

export default function VoiceInput({
    historySession, historyQuestion,
    onTranscript,
    disabled = false
}) {
    const recognitionRef = useRef(null);
    const started = useRef(null);
    const transcriptRef = useRef("");
    const [stats, setStats] = useState(null);
    useEffect(() => { if (stats) saveObservation(historySession, "speech", historyQuestion, stats); }, [stats, historySession, historyQuestion]);
    function finishStats() {
        if (started.current === null) return;
        const seconds = (performance.now() - started.current) / 1000;
        started.current = null;
        const text = transcriptRef.current;
        const words = text.match(/\b[\w]+(?:['’-][\w]+)*\b/g) || [];
        const fillers = text.match(/\b(?:um+|uh+|erm+|ah+|hmm+)\b/gi) || [];
        setStats({seconds, words: words.length, fillers: fillers.length, pace: seconds >= 3 && words.length ? Math.round(words.length * 60 / seconds) : null});
    }
    const callbackRef = useRef(onTranscript);

    const [listening, setListening] = useState(false);
    const [error, setError] = useState("");

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    useEffect(() => {
        callbackRef.current = onTranscript;
    }, [onTranscript]);

    useEffect(() => {
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setListening(true);
            started.current = performance.now();
            transcriptRef.current = "";
            setStats(null);
            setError("");
        };

        recognition.onresult = event => {
            let transcript = "";

            for (let i = 0; i < event.results.length; i++) {
                transcript +=
                    event.results[i][0].transcript + " ";
            }

            transcriptRef.current = transcript.trim();
            callbackRef.current(transcript.trim());
        };

        recognition.onerror = event => {
            finishStats();
            setError("Microphone error: " + event.error);
            setListening(false);
        };

        recognition.onend = () => {
            finishStats();
            setListening(false);
        };

        recognitionRef.current = recognition;

        return () => {
            recognition.onresult = null;
            recognition.onend = null;
            recognition.onerror = null;
            recognition.abort();
            recognitionRef.current = null;
        };
    }, [SpeechRecognition]);

    useEffect(() => {
        if (disabled) {
            recognitionRef.current?.abort();
        }
    }, [disabled]);

    function toggleMicrophone() {
        if (!recognitionRef.current) return;

        try {
            if (listening) {
                recognitionRef.current.stop();
            } else {
                setError("");
                recognitionRef.current.start();
            }
        } catch (e) {
            setError(e.message);
        }
    }

    if (!SpeechRecognition) {
        return (
            <Alert tone="warn" title="Speech recognition is unavailable">
                Try Google Chrome or type your answer in the box below.
            </Alert>
        );
    }

    return (
        <div className={`voice-panel ${listening ? "is-live" : ""}`}>
            <button
                type="button"
                className={`mic-btn ${listening ? "live" : ""}`}
                disabled={disabled}
                onClick={toggleMicrophone}
                aria-pressed={listening}
                aria-label={listening ? "Stop recording" : "Start speaking"}
            >
                {listening ? <MicOff size={24} /> : <Mic size={24} />}
            </button>

            <div className="voice-meta">
                <strong>{listening ? "Listening" : "Microphone inactive"}</strong>
                <span>
                    {listening
                        ? "Speak your answer. Select the button again to stop."
                        : "Select the microphone and start speaking."}
                </span>
                <small className="muted">
                    Review your transcription before submitting.
                    Starting again replaces the previous transcript.
                </small>
            </div>

            {listening && (
                <span className="live-badge">
                    <i aria-hidden="true" />
                    Mic on
                </span>
            )}

            {stats && <div className="communication-stats"><strong>Speech practice observations</strong><div className="communication-grid"><span>Mic duration <b>{stats.seconds.toFixed(1)} s</b></span><span>Recognized words <b>{stats.words}</b></span><span>Approx. pace <b>{stats.pace === null ? "N/A" : `${stats.pace} WPM`}</b></span><span>Detected fillers <b>{stats.fillers}</b></span></div><small className="muted">Based on the latest recognition attempt, including pauses. Recognition may omit fillers. {stats.fillers > 0 ? "Try a short silent pause instead of a filler." : "Review the transcript for accuracy."} Not part of your answer score.</small></div>}
            {error && (
                <div className="voice-error">
                    <Alert tone="warn">{error}</Alert>
                </div>
            )}
        </div>
    );
}
