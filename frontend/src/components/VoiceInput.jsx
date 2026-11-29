import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Alert } from "./ui";

export default function VoiceInput({
    onTranscript,
    disabled = false
}) {
    const recognitionRef = useRef(null);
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
            setError("");
        };

        recognition.onresult = event => {
            let transcript = "";

            for (let i = 0; i < event.results.length; i++) {
                transcript +=
                    event.results[i][0].transcript + " ";
            }

            callbackRef.current(transcript.trim());
        };

        recognition.onerror = event => {
            setError("Microphone error: " + event.error);
            setListening(false);
        };

        recognition.onend = () => {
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

            {error && (
                <div className="voice-error">
                    <Alert tone="warn">{error}</Alert>
                </div>
            )}
        </div>
    );
}
