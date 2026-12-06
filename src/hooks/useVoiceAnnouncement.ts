import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageCode, INDIAN_LANGUAGES, VoiceSpeedOption } from '../data/transoraData';

export function useVoiceAnnouncement(
  languageCode: LanguageCode,
  voiceSpeed: VoiceSpeedOption,
  elderlyMode: boolean
) {
  const [lastAnnouncement, setLastAnnouncement] = useState<string>(
    INDIAN_LANGUAGES[0].sampleAnnouncement
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const timerRef = useRef<number | null>(null);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      stopSpeaking();
      setLastAnnouncement(cleanText);
      setIsSpeaking(true);

      const langMeta =
        INDIAN_LANGUAGES.find((l) => l.code === languageCode) ?? INDIAN_LANGUAGES[0];

      const effectiveRate =
        elderlyMode || voiceSpeed === 'slow'
          ? 0.82
          : voiceSpeed === 'clear'
            ? 0.92
            : 1.0;

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.lang = langMeta.speechLang;
          utterance.rate = effectiveRate;
          utterance.pitch = 1.0;
          utterance.onend = () => setIsSpeaking(false);
          utterance.onerror = () => setIsSpeaking(false);
          window.speechSynthesis.speak(utterance);

          // Safety fallback timer in case browser sandbox mutes speechSynthesis events
          const approxMs = Math.max(2400, Math.min(9000, cleanText.length * 65));
          timerRef.current = window.setTimeout(() => {
            setIsSpeaking(false);
          }, approxMs);
          return;
        } catch {
          // Fall back to visual simulated playback below
        }
      }

      const fallbackMs = Math.max(2400, Math.min(7500, cleanText.length * 60));
      timerRef.current = window.setTimeout(() => {
        setIsSpeaking(false);
      }, fallbackMs);
    },
    [languageCode, voiceSpeed, elderlyMode, stopSpeaking]
  );

  const repeatLast = useCallback(() => {
    speak(lastAnnouncement);
  }, [speak, lastAnnouncement]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [stopSpeaking]);

  return {
    lastAnnouncement,
    setLastAnnouncement,
    isSpeaking,
    speak,
    repeatLast,
    stopSpeaking,
  };
}
