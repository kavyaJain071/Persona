// InterviewSpeech.js

let currentUtterance = null;

function getPreferredVoice() {
    const voices = window.speechSynthesis.getVoices();

    // Prefer Google voices if available
    let voice =
        voices.find(v => v.name.includes("Google UK English Female")) ||
        voices.find(v => v.name.includes("Google US English")) ||
        voices.find(v => v.lang.startsWith("en"));

    return voice || null;
}

export function speak(
    text,
    {
        rate = 0.95,
        pitch = 1,
        volume = 1,
        onStart = () => {},
        onEnd = () => {},
        onError = () => {}
    } = {}
) {

    stopSpeaking();

    currentUtterance = new SpeechSynthesisUtterance(text);

    currentUtterance.rate = rate;
    currentUtterance.pitch = pitch;
    currentUtterance.volume = volume;
    currentUtterance.lang = "en-US";

    const voice = getPreferredVoice();

    if (voice) {
        currentUtterance.voice = voice;
    }

    currentUtterance.onstart = onStart;

    currentUtterance.onend = () => {
        currentUtterance = null;
        onEnd();
    };

    currentUtterance.onerror = (err) => {
        console.error(err);
        currentUtterance = null;
        onError(err);
    };

    window.speechSynthesis.speak(currentUtterance);
}

export function stopSpeaking() {

    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
    }

    currentUtterance = null;
}

export function pauseSpeaking() {

    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
    }

}

export function resumeSpeaking() {

    if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
    }

}

export function isSpeaking() {

    return window.speechSynthesis.speaking;

}

export function initializeSpeech() {

    return new Promise((resolve) => {

        let voices = speechSynthesis.getVoices();

        if (voices.length > 0) {
            resolve();
            return;
        }

        speechSynthesis.onvoiceschanged = () => {
            resolve();
        };

    });

}