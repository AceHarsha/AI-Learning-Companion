"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MessageInstance } from "antd/es/message/interface";
import type { TutorLanguage } from "@/lib/prompts";

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResultEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface BrowserSpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

interface UseVoiceTutorOptions {
  language: TutorLanguage;
  messageApi: MessageInstance;
  onTranscriptChange: (nextText: string) => void;
}

function pickVoiceForLanguage(
  voices: SpeechSynthesisVoice[],
  language: TutorLanguage
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (language === "hi") {
    return (
      voices.find(
        (v) =>
          v.lang.toLowerCase() === "hi-in" &&
          /google|lekha/i.test(v.name)
      ) ||
      voices.find((v) => v.lang.toLowerCase() === "hi-in") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
      voices[0]
    );
  }

  return (
    voices.find(
      (v) =>
        v.lang.toLowerCase() === "en-in" &&
        /rishi|veena|google/i.test(v.name)
    ) ||
    voices.find((v) => v.lang.toLowerCase() === "en-in") ||
    voices.find((v) => v.lang.toLowerCase() === "en-us") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
    voices[0]
  );
}

export function useVoiceTutor({
  language,
  messageApi,
  onTranscriptChange,
}: UseVoiceTutorOptions) {
  const [ttsSupported, setTtsSupported] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null
  );
  const [micError, setMicError] = useState<string | null>(null);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>("");
  const onTranscriptChangeRef = useRef(onTranscriptChange);
  onTranscriptChangeRef.current = onTranscriptChange;

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore when recognition has already ended
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  // Reset active recognition cleanly if language changes mid-recording
  useEffect(() => {
    if (isListening) {
      stopListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const hasTts = "speechSynthesis" in window;
    setTtsSupported(hasTts);

    const w = window as BrowserSpeechWindow;
    setSttSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));

    if (!hasTts) {
      return () => {
        recognitionRef.current?.abort();
      };
    }

    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  const speak = useCallback(
    (text: string, messageId: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        messageApi.warning("Text-to-speech is not supported in this browser.");
        return;
      }

      window.speechSynthesis.cancel();

      const availableVoices =
        voicesRef.current.length > 0
          ? voicesRef.current
          : window.speechSynthesis.getVoices();
      voicesRef.current = availableVoices;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "hi" ? "hi-IN" : "en-IN";

      const chosenVoice = pickVoiceForLanguage(availableVoices, language);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    },
    [language, messageApi]
  );

  const toggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      if (prev) {
        stopSpeech();
      }
      return !prev;
    });
  }, [stopSpeech]);

  const toggleListening = useCallback(
    (currentDraft: string) => {
      if (typeof window === "undefined") return;

      if (isListening) {
        stopListening();
        return;
      }

      const w = window as BrowserSpeechWindow;
      const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

      if (!SpeechRec) {
        const msg =
          "Voice input is not supported in this browser. Try Chrome or Edge.";
        setMicError(msg);
        messageApi.warning(msg);
        return;
      }

      setMicError(null);
      baseTextRef.current = currentDraft.trim();

      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language === "hi" ? "hi-IN" : "en-IN";

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? "";
          if (!text) continue;
          if (result.isFinal) {
            finalTranscript += `${text} `;
          } else {
            interimTranscript += `${text} `;
          }
        }

        const spoken = `${finalTranscript}${interimTranscript}`.trim();
        const combined = [baseTextRef.current, spoken]
          .filter(Boolean)
          .join(" ");
        onTranscriptChangeRef.current(combined);
      };

      recognition.onerror = (event) => {
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          const msg =
            "Permission Denied: Please check browser mic settings";
          setMicError(msg);
          messageApi.warning(msg);
        } else if (
          event.error &&
          event.error !== "aborted" &&
          event.error !== "no-speech"
        ) {
          const msg = `Voice input error: ${event.error}`;
          setMicError(msg);
          messageApi.warning(msg);
        }
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
      };

      try {
        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        messageApi.warning("Unable to start microphone dictation.");
      }
    },
    [isListening, language, messageApi, stopListening]
  );

  return {
    ttsSupported,
    sttSupported,
    autoSpeak,
    isListening,
    micError,
    speakingMessageId,
    speak,
    stopSpeech,
    toggleAutoSpeak,
    toggleListening,
    stopListening,
  };
}
