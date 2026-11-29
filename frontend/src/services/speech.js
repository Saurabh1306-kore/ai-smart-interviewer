export function speakQuestion(text) {

    if (!("speechSynthesis" in window)) {
        return false;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-IN";
    speech.rate = 0.9;
    speech.pitch = 1;
    speech.volume = 1;

    window.speechSynthesis.speak(speech);

    return true;
}

export function stopSpeaking() {
    window.speechSynthesis?.cancel();
}