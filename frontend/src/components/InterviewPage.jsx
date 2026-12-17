import {
  Clock3,
  Lightbulb,
  Mic,
  MicOff,
  Code2,
  FileText,
  Volume2,
  VolumeX,
  RotateCcw,
  Trash2,
  ArrowRight,
  AlertCircle,
  Sparkles,
  ChevronLeft,
  CheckCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import VoiceVisualizer from "./VoiceVisualizer";
import useTheme from "../context/ThemeContext";
import { apiFetch } from "../api";

const joinText = (...parts) => parts.filter(Boolean).join(" ");

// Unsent answers survive a refresh. Storage can be unavailable, so never throw.
const draftKey = (sessionId, questionId) => `persona-draft-${sessionId}-${questionId}`;

function readDraft(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch {
    return null;
  }
}

function writeDraft(key, draft) {
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
  } catch { /* drafts are optional */ }
}

const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "cpp", label: "C++" },
  { value: "sql", label: "SQL" },
];

export default function InterviewPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { theme } = useTheme();

  const [quesChange, setQuesChange] = useState(0);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(10);

  const savedTranscript = useRef("");
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [ans, setAns] = useState("");

  const [questionId, setQuestionId] = useState(0);
  const [question, setQuestion] = useState("Loading your interview question...");
  const [prepTime, setPrepTime] = useState(15);
  const [maxTime, setMaxTime] = useState(120);
  const [hint, setHint] = useState("Take a deep breath and outline your thoughts before speaking.");

  const [state, setState] = useState("loading"); // "loading" | "preparing" | "answering" | "submitting"
  const [timeLeft, setTimeLeft] = useState(-1);
  const [totalTimerDuration, setTotalTimerDuration] = useState(1);

  const [activeTab, setActiveTab] = useState("transcript"); // "transcript" | "editor"
  const [code, setCode] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");

  // Voice & Speech controls
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [submissionError, setSubmissionError] = useState("");

  const recognitionRef = useRef(null);
  const isMicMutedRef = useRef(isMicMuted);
  const utteranceRef = useRef(null);
  const interimRef = useRef("");
  const isReplayingRef = useRef(false);

  // Stop any active speech synthesis
  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsAiSpeaking(false);
    }
  };

  // Speak function with promise and abort support
  function speak(text) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !text) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utteranceRef.current = utterance;

      utterance.onstart = () => {
        setIsAiSpeaking(true);
      };

      utterance.onend = () => {
        setIsAiSpeaking(false);
        resolve();
      };

      utterance.onerror = () => {
        setIsAiSpeaking(false);
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  // Replay question audio
  const handleReplayQuestion = async () => {
    if (!question) return;
    const recognition = state === "answering" ? recognitionRef.current : null;
    if (recognition) {
      isReplayingRef.current = true;
      try {
        recognition.stop();
      } catch { /* already stopped */ }
    }
    await speak(question);
    isReplayingRef.current = false;
    if (recognition && recognitionRef.current === recognition && !isMicMutedRef.current) {
      try {
        recognition.start();
      } catch { /* onend restarts it */ }
    }
  };

  const startAnswering = () => {
    stopSpeaking();
    setTimeLeft(maxTime);
    setTotalTimerDuration(maxTime);
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) {
      setSpeechError("Voice input is not supported in this browser. You can type your answer below.");
    }
    setState("answering");
  };

  const resetForNextQuestion = () => {
    savedTranscript.current = "";
    interimRef.current = "";
    setCurrentTranscript("");
    setAns("");
    setCode("");
    setSpeechError("");
    setTimeLeft(-1);
    setState("loading");
  };

  // Fetch current question details
  useEffect(() => {
    async function fetchQuestionDetails() {
      try {
        const res = await apiFetch(`/fetch_interview/${id}/current`);
        const data = await res.json();

        if (res.status === 409) {
          navigate(`/feedback/${id}`, { replace: true });
          return;
        }

        if (res.ok && data.question) {
          setQuestionNumber(data.question_number);
          setTotalQuestions(data.total_questions);
          setQuestionId(data.question["id"]);
          setQuestion(data.question["question"]);
          const draft = readDraft(draftKey(id, data.question["id"]));
          if (draft) {
            savedTranscript.current = draft.answer || "";
            setAns(draft.answer || "");
            setCode(draft.code || "");
            if (draft.language) setCodeLanguage(draft.language);
          }
          const pTime = data.question["thinking_time"] || 15;
          const mTime = data.question["time_limit"] || 120;
          setPrepTime(pTime);
          setMaxTime(mTime);
          setHint(data.question["hint"] || "Structure your answer: Context, Action, Result, and Key Learnings.");
          setLoadError("");
          setTimeLeft(pTime);
          setTotalTimerDuration(pTime);
          setState("preparing");
        } else {
          throw new Error(data.message || "Could not load this interview question.");
        }
      } catch (err) {
        console.error("Failed to fetch question:", err);
        setLoadError(err.message || "Could not load this interview question.");
      }
    }

    fetchQuestionDetails();

    return () => {
      stopSpeaking();
    };
  }, [quesChange, id, navigate]);

  useEffect(() => {
    if (state === "loading" || !questionId) return;
    writeDraft(
      draftKey(id, questionId),
      ans || code ? { answer: ans, code, language: codeLanguage } : null,
    );
  }, [ans, code, codeLanguage, id, questionId, state]);

  // Warn before a refresh or tab close throws away the current answer
  useEffect(() => {
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // Handle state transitions: preparing & answering
  useEffect(() => {
    if (state === "preparing") {
      let timer;
      let cancelled = false;
      async function startPrep() {
        if (question) {
          // Some browsers never report the end of speech, so don't wait forever.
          await Promise.race([
            speak(question),
            new Promise((resolve) => setTimeout(resolve, Math.max(6000, question.length * 100))),
          ]);
        }
        if (cancelled) return;
        let remaining = prepTime;
        timer = setInterval(() => {
          remaining -= 1;
          if (remaining > 0) {
            setTimeLeft(remaining);
          } else {
            clearInterval(timer);
            startAnswering();
          }
        }, 1000);
      }

      startPrep();

      return () => {
        cancelled = true;
        clearInterval(timer);
        stopSpeaking();
      };
    } else if (state === "answering") {
      let timer;
      let isIntentionallyStopped = false;

      const SpeechRecognitionClass =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognitionClass) {
        const recognition = new SpeechRecognitionClass();
        recognitionRef.current = recognition;

        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        if (!isMicMuted) {
          try {
            recognition.start();
          } catch (e) {
            console.warn("Speech recognition already active", e);
          }
        }

        let micUnavailable = false;

        // Finished phrases are appended once, so manual edits are never overwritten.
        recognition.onresult = (event) => {
          if (isIntentionallyStopped) return;
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const text = event.results[i][0].transcript.trim();
            if (event.results[i].isFinal) {
              savedTranscript.current = joinText(savedTranscript.current, text);
            } else {
              interim = joinText(interim, text);
            }
          }

          interimRef.current = interim;
          setCurrentTranscript(interim);
          setAns(savedTranscript.current);
        };

        recognition.onend = () => {
          if (isIntentionallyStopped) return;
          if (interimRef.current) {
            savedTranscript.current = joinText(savedTranscript.current, interimRef.current);
            interimRef.current = "";
            setAns(savedTranscript.current);
          }
          setCurrentTranscript("");

          if (!micUnavailable && !isMicMutedRef.current && !isReplayingRef.current) {
            try {
              recognition.start();
            } catch {
              // Ignore restart error
            }
          }
        };

        recognition.onerror = (event) => {
          console.warn("Speech recognition error:", event.error);
          if (["not-allowed", "service-not-allowed", "audio-capture", "network"].includes(event.error)) {
            micUnavailable = true;
            setSpeechError(
              event.error === "network"
                ? "Voice recognition could not reach its service. Type your answer below."
                : "No microphone access. Allow it in your browser, or type your answer below.",
            );
          } else if (event.error !== "no-speech" && event.error !== "aborted") {
            setSpeechError(`Voice notice: ${event.error}`);
          }
        };
      }

      let remaining = maxTime;
      timer = setInterval(() => {
        remaining -= 1;
        setTimeLeft(Math.max(remaining, 0));
        if (remaining <= 0) {
          clearInterval(timer);
          isIntentionallyStopped = true;
          try {
            recognitionRef.current?.stop();
          } catch { /* already stopped */ }
          setState("submitting");
        }
      }, 1000);

      return () => {
        clearInterval(timer);
        isIntentionallyStopped = true;
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch { /* already stopped */ }
          recognitionRef.current = null;
        }
      };
    } else if (state === "submitting") {
      window.speechSynthesis?.cancel(); // the utterance's onerror updates the UI
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch { /* already stopped */ }
      }

      async function submitAnswer() {
        try {
          const spoken = joinText(ans.trim(), interimRef.current);
          interimRef.current = "";
          savedTranscript.current = spoken;
          const finalSubmission = `${spoken}${code.trim() ? `\n\n\`\`\`${codeLanguage}\n${code.trim()}\n\`\`\`` : ""}`;

          const res = await apiFetch(`/interview/${id}/answer`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              question_id: questionId,
              transcript: finalSubmission,
              language: "English",
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || "Your answer could not be saved.");
          }

          writeDraft(draftKey(id, questionId), null);
          if (data["finished"]) {
            navigate(`/feedback/${id}`);
          } else if (data.next_question) {
            setQuestionNumber((prev) => prev + 1);
            setSubmissionError("");
            resetForNextQuestion();
            setQuesChange((prev) => prev + 1);
          } else {
            throw new Error("The server did not confirm that your answer was saved.");
          }
        } catch (err) {
          console.error("Submission failed:", err);
          // Show everything that was captured, so the retry sends the same answer.
          setAns(savedTranscript.current);
          setCurrentTranscript("");
          setSubmissionError(err.message || "Your answer could not be saved. Please retry.");
          setState("submitError");
        }
      }

      submitAnswer();
    }
    // Runs once per phase change; re-running on other values would restart the timers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, quesChange]);

  // Toggle Mic Pause/Resume
  const handleToggleMic = () => {
    if (state !== "answering") return;

    if (isMicMuted) {
      isMicMutedRef.current = false;
      setIsMicMuted(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch { /* already stopped */ }
      }
    } else {
      isMicMutedRef.current = true;
      setIsMicMuted(true);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch { /* already stopped */ }
      }
    }
  };

  // Clear transcript
  const handleClearTranscript = () => {
    savedTranscript.current = "";
    interimRef.current = "";
    setCurrentTranscript("");
    setAns("");
  };

  // Explicit submit / next
  const handleNextQuestion = () => {
    const isEmpty = !ans.trim() && !currentTranscript && !code.trim();
    if (isEmpty && !window.confirm("Submit without an answer? You can't come back to this question.")) {
      return;
    }
    setSubmissionError("");
    stopSpeaking();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { /* already stopped */ }
    }
    setState("submitting");
  };

  // Calculate timer percentage
  const timerPercentage = Math.max(0, Math.min(100, (timeLeft / (totalTimerDuration || 1)) * 100));

  // Determine state badge info
  const getStateInfo = () => {
    switch (state) {
      case "loading":
        return { label: "Preparing Question", color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" };
      case "preparing":
        return { label: "Thinking Time", color: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300/40" };
      case "answering":
        return isMicMuted
          ? { label: "Mic Muted", color: "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300" }
          : { label: "Live Listening", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300/40" };
      case "submitting":
        return { label: "Analyzing Response...", color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300" };
      case "submitError":
        return { label: "Answer Not Saved", color: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" };
      default:
        return { label: "In Progress", color: "bg-slate-100 text-slate-700" };
    }
  };

  const stateInfo = getStateInfo();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-slate-100/60 to-white dark:from-slate-950 dark:via-slate-900 dark:to-[#080d1a] transition-colors duration-300 pt-20 pb-16 px-4 md:px-8">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Top Navigation & Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to leave this interview? Your current question progress may not be saved.")) {
                  stopSpeaking();
                  navigate("/");
                }
              }}
              className="flex items-center gap-1.5 text-xs md:text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <ChevronLeft size={16} /> Exit Session
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Question #{questionNumber} of {totalQuestions}
            </span>
          </div>

          {loadError && (
            <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              <span>{loadError}</span>
              <button
                onClick={() => setQuesChange((prev) => prev + 1)}
                className="shrink-0 rounded-lg bg-white px-3 py-1.5 font-semibold text-rose-700 dark:bg-slate-900 dark:text-rose-300"
              >
                Try again
              </button>
            </div>
          )}

          {submissionError && (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
              {submissionError} Your answer is still here; retry the submission or edit it before trying again.
            </div>
          )}

          <div className="flex items-center gap-3">
            {/* Status Badge */}
            <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${stateInfo.color}`}>
              {state === "answering" && !isMicMuted && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              )}
              {state === "preparing" && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
              {stateInfo.label}
            </div>

            {/* Timer Badge */}
            <div
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs md:text-sm font-bold border transition-all ${
                timeLeft <= 10 && state === "answering"
                  ? "bg-rose-50 text-rose-600 border-rose-300 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800 animate-pulse"
                  : timeLeft <= 30 && state === "answering"
                  ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700"
                  : "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
              }`}
            >
              <Clock3 size={15} />
              <span>{timeLeft >= 0 ? `${timeLeft}s` : "--"}</span>
            </div>
          </div>
          {(state === "preparing" || state === "answering") && (
            <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${state === "preparing" ? "bg-amber-500" : "bg-indigo-500"}`}
                style={{ width: `${timerPercentage}%` }}
              />
            </div>
          )}
        </div>

        {/* Question & AI Persona Card */}
        <div className="relative overflow-hidden bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm">
          {/* Subtle gradient glow in background */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent rounded-full blur-3xl -z-10 pointer-events-none" />

          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* AI Persona Avatar */}
            <div className="flex flex-col items-center gap-2 flex-shrink-0">
              <div className="relative">
                <div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-md transition-all duration-300 ${
                    isAiSpeaking
                      ? "bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 ring-4 ring-indigo-500/30 scale-105"
                      : "bg-gradient-to-tr from-slate-700 to-slate-900 dark:from-slate-800 dark:to-slate-700"
                  }`}
                >
                  <Sparkles className={`w-8 h-8 ${isAiSpeaking ? "animate-spin" : ""}`} />
                </div>
                {isAiSpeaking && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-indigo-500 border-2 border-white dark:border-slate-900" />
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Persona AI
              </span>
            </div>

            {/* Question Text & Controls */}
            <div className="flex-1 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {state === "loading" ? (
                    <span className="inline-block animate-pulse text-slate-400">Loading next question...</span>
                  ) : (
                    question
                  )}
                </h2>
              </div>

              {/* Audio & Prep Controls */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {isAiSpeaking ? (
                  <button
                    onClick={stopSpeaking}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                  >
                    <VolumeX size={14} /> Mute AI Voice
                  </button>
                ) : (
                  <button
                    onClick={handleReplayQuestion}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 transition"
                  >
                    <Volume2 size={14} /> Replay Question
                  </button>
                )}

                {state === "preparing" && (
                  <button
                    onClick={startAnswering}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
                  >
                    <Mic size={14} /> Skip Prep & Answer Now
                  </button>
                )}

                {/* Hint Pill */}
                {hint && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 px-3 py-1.5 rounded-lg">
                    <Lightbulb size={13} className="text-amber-500" />
                    <span>{hint}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Voice Visualizer Stage (Shown during prep and answering) */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl p-4 shadow-sm">
          <VoiceVisualizer
            isListening={state === "answering" && !isMicMuted}
            isAiSpeaking={isAiSpeaking}
            onToggleMic={handleToggleMic}
          />

          {/* Voice Input Controls & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              {state === "answering" && (
                <button
                  onClick={handleToggleMic}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    isMicMuted
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 hover:bg-amber-200"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {isMicMuted ? <Mic size={14} /> : <MicOff size={14} />}
                  {isMicMuted ? "Resume Mic" : "Pause Mic"}
                </button>
              )}

              {ans && (
                <button
                  onClick={handleClearTranscript}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                  title="Clear spoken answer"
                >
                  <Trash2 size={14} /> Clear Text
                </button>
              )}
            </div>

            {speechError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-500 dark:text-rose-400">
                <AlertCircle size={14} />
                <span>{speechError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Workspace: Transcript / Code Editor */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 bg-slate-50/50 dark:bg-slate-800/40">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("transcript")}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition ${
                  activeTab === "transcript"
                    ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <FileText size={16} /> Spoken Transcript
                {ans && (
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                )}
              </button>

              <button
                onClick={() => setActiveTab("editor")}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition ${
                  activeTab === "editor"
                    ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                    : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <Code2 size={16} /> Code Solution
                {code && (
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                )}
              </button>
            </div>

            <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
              {activeTab === "transcript" ? "Editable live voice transcript" : "Optional code editor"}
            </span>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === "transcript" ? (
              <div className="space-y-3">
                <textarea
                  value={ans}
                  onChange={(e) => {
                    savedTranscript.current = e.target.value;
                    setAns(e.target.value);
                  }}
                  placeholder={
                    state === "answering"
                      ? "Start speaking your answer... It will be transcribed here automatically. You can also edit it directly!"
                      : "Your voice response will appear here once the answering phase begins..."
                  }
                  rows={8}
                  className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 text-base leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition resize-y font-normal"
                />

                {currentTranscript && (
                  <div className="text-xs text-indigo-500 dark:text-indigo-400 italic flex items-center gap-1.5 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    Transcribing: "{currentTranscript}"
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Language
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                >
                  {CODE_LANGUAGES.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <Editor
                  height="340px"
                  language={codeLanguage}
                  value={code}
                  onChange={(value) => setCode(value || "")}
                  theme={theme === "dark" ? "vs-dark" : "vs-light"}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: "on",
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            onClick={() => setActiveTab(activeTab === "transcript" ? "editor" : "transcript")}
            className="flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition text-sm font-medium shadow-sm"
          >
            {activeTab === "transcript" ? <Code2 size={16} /> : <FileText size={16} />}
            {activeTab === "transcript" ? "Switch to Code Editor" : "Switch to Transcript"}
          </button>

          <button
            onClick={state === "submitError" ? () => setState("submitting") : handleNextQuestion}
            disabled={state === "submitting" || state === "loading"}
            className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 transition duration-200 disabled:opacity-60"
          >
            <span>
              {state === "submitting"
                ? "Submitting..."
                : state === "submitError"
                  ? "Retry Submission"
                  : state === "preparing"
                    ? "Skip Question"
                    : "Submit & Next Question"}
            </span>
            <ArrowRight size={18} />
          </button>
        </div>

      </div>
    </div>
  );
}