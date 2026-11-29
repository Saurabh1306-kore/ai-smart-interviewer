
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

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
            <p className="warning">
                Speech recognition is unavailable.
                Try Google Chrome or type your answer.
            </p>
        );
    }

    return (
        <div className="voice-panel">

            <div className="actions">
                <button
                    type="button"
                    className={
                        listening ? "btn danger" : "btn"
                    }
                    disabled={disabled}
                    onClick={toggleMicrophone}
                >
                    {listening
                        ? <MicOff size={18} />
                        : <Mic size={18} />}

                    {listening
                        ? "Stop Recording"
                        : "Start Speaking"}
                </button>

                <span className="muted">
                    {listening
                        ? "Listening..."
                        : "Microphone inactive"}
                </span>
            </div>

            {error && (
                <p className="warning">{error}</p>
            )}

            <small className="muted">
                Review your transcription before submitting.
                Starting again replaces the previous transcript.
            </small>

        </div>
    );
}
