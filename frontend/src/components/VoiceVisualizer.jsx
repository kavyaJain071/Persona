import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";

export default function VoiceVisualizer({
  isListening = false,
  isAiSpeaking = false,
  onToggleMic,
  volume = 0,
}) {
  const [audioLevel, setAudioLevel] = useState(0);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Setup real microphone audio analysis when listening
  useEffect(() => {
    let active = true;

    if (isListening) {
      async function setupAudio() {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;

          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return;

          const audioContext = new AudioContextClass();
          audioContextRef.current = audioContext;

          const analyser = audioContext.createAnalyser();
          analyser.fftSize = 64;
          analyser.smoothingTimeConstant = 0.8;
          analyserRef.current = analyser;

          const source = audioContext.createMediaStreamSource(stream);
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const checkAudio = () => {
            if (!active) return;
            analyser.getByteFrequencyData(dataArray);

            // Compute average volume
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setAudioLevel(avg);

            animationFrameRef.current = requestAnimationFrame(checkAudio);
          };

          checkAudio();
        } catch (err) {
          console.warn("Microphone access for visualizer not granted or unavailable", err);
        }
      }

      setupAudio();
    } else {
      setAudioLevel(0);
    }

    return () => {
      active = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, [isListening]);

  // Compute heights for 16 wave bars
  const bars = [0.3, 0.5, 0.8, 0.6, 0.9, 0.4, 0.7, 1.0, 0.7, 0.4, 0.9, 0.6, 0.8, 0.5, 0.3];

  return (
    <div className="flex flex-col items-center justify-center py-4">
      <div className="relative flex items-center justify-center">
        {/* Outer ambient glow rings when active */}
        {isListening && (
          <>
            <div
              className="absolute -inset-4 rounded-full bg-emerald-500/20 dark:bg-emerald-400/20 blur-xl animate-pulse"
              style={{
                transform: `scale(${1 + Math.min(audioLevel / 80, 0.5)})`,
                transition: "transform 0.1s ease-out",
              }}
            />
            <div className="absolute -inset-2 rounded-full border border-emerald-500/30 dark:border-emerald-400/30 animate-pulse-ring" />
          </>
        )}

        {isAiSpeaking && (
          <>
            <div className="absolute -inset-4 rounded-full bg-indigo-500/20 dark:bg-indigo-400/20 blur-xl animate-pulse" />
            <div className="absolute -inset-2 rounded-full border border-indigo-500/30 dark:border-indigo-400/30 animate-pulse-ring" />
          </>
        )}

        {/* Central mic status button */}
        <button
          type="button"
          onClick={onToggleMic}
          className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${
            isListening
              ? "bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-emerald-500/30 ring-4 ring-emerald-500/20 scale-105"
              : isAiSpeaking
              ? "bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-indigo-500/30 ring-4 ring-indigo-500/20"
              : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-600"
          }`}
          title={isListening ? "Mute Microphone" : "Unmute Microphone"}
        >
          {isAiSpeaking ? (
            <Volume2 className="w-7 h-7 animate-bounce" />
          ) : isListening ? (
            <Mic className="w-7 h-7 animate-pulse" />
          ) : (
            <MicOff className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Dynamic Sound Wave Spectrum */}
      <div className="mt-4 flex items-center justify-center gap-1.5 h-10 px-4">
        {bars.map((weight, index) => {
          let heightPx = 6;
          if (isListening) {
            // Dynamic based on real audio level + baseline animation
            const dynamicScale = Math.max(audioLevel / 40, 0.25);
            heightPx = Math.min(Math.max(6, Math.round(weight * 36 * dynamicScale)), 38);
          } else if (isAiSpeaking) {
            // Animated rhythmic wave when AI is talking
            heightPx = Math.round(8 + Math.sin((index + Date.now() / 150) % 10) * 14 * weight);
          }

          return (
            <span
              key={index}
              className={`w-1 rounded-full transition-all duration-75 ${
                isListening
                  ? "bg-gradient-to-t from-emerald-600 to-teal-400 dark:from-emerald-400 dark:to-teal-300"
                  : isAiSpeaking
                  ? "bg-gradient-to-t from-indigo-600 to-violet-400 dark:from-indigo-400 dark:to-violet-300"
                  : "bg-slate-300 dark:bg-slate-700"
              }`}
              style={{
                height: `${heightPx}px`,
              }}
            />
          );
        })}
      </div>

      {/* Status Label */}
      <div className="mt-2 text-xs font-medium tracking-wide flex items-center gap-1.5">
        {isListening ? (
          <>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-emerald-600 dark:text-emerald-400">
              {audioLevel > 15 ? "Voice detected • Listening..." : "Listening... Speak clearly"}
            </span>
          </>
        ) : isAiSpeaking ? (
          <>
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            <span className="text-indigo-600 dark:text-indigo-400">Persona AI is speaking...</span>
          </>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">Microphone standby</span>
        )}
      </div>
    </div>
  );
}
