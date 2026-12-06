
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Globe,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
} from 'lucide-react';

import {
  ChatMessage,
  LanguageOption,
  ScreenId,
} from '../data/transoraData';

import {
  ApiBus,
  askAssistant,
  getAssistantPrompts,
} from '../services/transitApi';

interface AssistantScreenProps {
  currentLanguage: LanguageOption;
  currentLocation: string;
  destination: string;
  onNavigate: (screen: ScreenId) => void;
  onSpeak: (text: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: SpeechRecognitionEventLike) => void)
    | null;
  onerror:
    | ((event: SpeechRecognitionErrorLike) => void)
    | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

const getLanguageText = (languageCode: string) => {
  const isTamil = languageCode.toLowerCase().startsWith('ta');

  return {
    isTamil,
    assistantFailed: isTamil
      ? 'உதவியாளருடன் இணைக்க முடியவில்லை'
      : 'Assistant Request Failed',
    connectionError: isTamil
      ? 'TRANSORA சேவையுடன் இணைக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
      : 'Unable to connect to the TRANSORA assistant service. Please try again.',
    checking: isTamil
      ? 'பேருந்து தகவல்கள் சரிபார்க்கப்படுகின்றன...'
      : 'Checking transit information...',
    listening: isTamil ? 'கேட்கிறது...' : 'Listening...',
    tapToSpeak: isTamil ? 'பேச தொடங்கு' : 'Tap to Speak',
    send: isTamil ? 'அனுப்பு' : 'Send',
    repeat: isTamil ? 'பதிலை மீண்டும் கேள்' : 'Repeat Reply',
    speak: isTamil ? 'கேள்' : 'Speak',
    inputPlaceholder: isTamil
      ? 'உங்கள் கேள்வியை தமிழில் கேட்கவும்...'
      : 'Ask your question in English...',
    speechUnsupported: isTamil
      ? 'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. Chrome அல்லது Edge பயன்படுத்தவும்.'
      : 'Voice input is not supported in this browser. Please use Chrome or Edge.',
    microphoneError: isTamil
      ? 'மைக்ரோஃபோனை அணுக முடியவில்லை. அனுமதியை சரிபார்க்கவும்.'
      : 'Unable to access the microphone. Please check microphone permission.',
    noSpeech: isTamil
      ? 'குரல் கேட்கப்படவில்லை. மீண்டும் முயற்சிக்கவும்.'
      : 'No speech was detected. Please try again.',
    networkError: isTamil
      ? 'குரல் சேவை இணைப்பில் சிக்கல் ஏற்பட்டது.'
      : 'A problem occurred with the speech recognition connection.',
    promptsLoading: isTamil
      ? 'கேள்விகள் ஏற்றப்படுகின்றன...'
      : 'Loading suggested questions...',
    noPrompts: isTamil
      ? 'தற்போது பரிந்துரைக்கப்பட்ட கேள்விகள் இல்லை.'
      : 'No suggested questions are currently available.',
  };
};

export const AssistantScreen: React.FC<AssistantScreenProps> = ({
  currentLanguage,
  currentLocation,
  destination,
  onNavigate,
  onSpeak,
}) => {
  const languageText = getLanguageText(currentLanguage.code);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: currentLanguage.greetingReply,
      timestamp: 'Just now',
      routeHint: `${currentLanguage.name} (${currentLanguage.nativeName})`,
    },
  ]);

  const [matchedBusesMap, setMatchedBusesMap] = useState<
    Record<string, ApiBus[]>
  >({});

  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [isLoadingPrompts, setIsLoadingPrompts] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Update the greeting when the selected language changes.
  useEffect(() => {
    setMessages((previousMessages) => {
      const hasOnlyGreeting =
        previousMessages.length === 1 &&
        previousMessages[0].id === 'init-1';

      if (hasOnlyGreeting) {
        return [
          {
            id: 'init-1',
            sender: 'assistant',
            text: currentLanguage.greetingReply,
            timestamp: 'Just now',
            routeHint: `${currentLanguage.name} (${currentLanguage.nativeName})`,
          },
        ];
      }

      return previousMessages;
    });
  }, [currentLanguage]);

  // Fetch suggested questions from the backend.
  useEffect(() => {
    let isActive = true;

    const loadSuggestedQuestions = async () => {
      setIsLoadingPrompts(true);

      try {
        const prompts = await getAssistantPrompts(
          currentLanguage.code
        );

        if (isActive) {
          setSuggestedQuestions(prompts);
        }
      } catch {
        if (isActive) {
          setSuggestedQuestions([]);
        }
      } finally {
        if (isActive) {
          setIsLoadingPrompts(false);
        }
      }
    };

    void loadSuggestedQuestions();

    return () => {
      isActive = false;
    };
  }, [currentLanguage.code]);

  // Stop voice recognition when the screen is unmounted.
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  // Send the user's actual question to the backend.
  const sendToBackendAssistant = async (userText: string) => {
    const clean = userText.trim();

    if (!clean || isSending) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: nowLabel,
    };

    setMessages((previousMessages) => [
      ...previousMessages,
      userMessage,
    ]);

    setIsSending(true);
    setErrorMessage(null);

    try {
      const response = await askAssistant({
        message: clean,
        language: currentLanguage.code,
        from: currentLocation || undefined,
        to: destination || undefined,
      });

      const assistantId = `a-${Date.now()}`;

      const assistantMessage: ChatMessage = {
        id: assistantId,
        sender: 'assistant',
        text: response.reply,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        routeHint:
          response.routeHint ??
          `TRANSORA Assistant · ${currentLanguage.nativeName}`,
      };

      if (response.buses && response.buses.length > 0) {
        setMatchedBusesMap((previousMap) => ({
          ...previousMap,
          [assistantId]: response.buses!,
        }));
      }

      setMessages((previousMessages) => [
        ...previousMessages,
        assistantMessage,
      ]);

      // Read the backend response in the selected language.
      onSpeak(response.reply);
    } catch (error) {
      const friendlyError =
        error instanceof Error
          ? error.message
          : languageText.connectionError;

      setErrorMessage(friendlyError);
    } finally {
      setIsSending(false);
    }
  };

  // Handle typed questions.
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!inputValue.trim() || isSending) return;

    const question = inputValue.trim();

    setInputValue('');
    void sendToBackendAssistant(question);
  };

  // Start actual microphone-based speech recognition.
  const handleVoiceTap = () => {
    if (isSending) return;

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const speechWindow = window as SpeechRecognitionWindow;

    const SpeechRecognitionConstructor =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionConstructor) {
      setErrorMessage(languageText.speechUnsupported);
      return;
    }

    setErrorMessage(null);

    try {
      const recognition = new SpeechRecognitionConstructor();

      recognition.lang = languageText.isTamil
        ? 'ta-IN'
        : 'en-IN';

      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        let recognizedText = '';

        for (
          let index = event.resultIndex;
          index < event.results.length;
          index++
        ) {
          const result = event.results[index];

          if (result.isFinal && result.length > 0) {
            recognizedText += result[0].transcript;
          }
        }

        const finalText = recognizedText.trim();

        if (finalText) {
          setInputValue(finalText);
          void sendToBackendAssistant(finalText);
        } else {
          setErrorMessage(languageText.noSpeech);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted') return;

        if (event.error === 'not-allowed') {
          setErrorMessage(languageText.microphoneError);
        } else if (event.error === 'no-speech') {
          setErrorMessage(languageText.noSpeech);
        } else if (event.error === 'network') {
          setErrorMessage(languageText.networkError);
        } else {
          setErrorMessage(languageText.connectionError);
        }

        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);

      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setErrorMessage(languageText.connectionError);
    }
  };

  const latestAssistantMessage =
    [...messages]
      .reverse()
      .find((message) => message.sender === 'assistant')?.text ??
    currentLanguage.greetingReply;

  return (
    <div className="space-y-5">

      {/* Assistant Header Card */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
            TRANSORA AI Voice Assistant
          </h1>

          <p className="text-sm text-slate-600 mt-1">
            Connected to TRANSORA assistant in{' '}
            {currentLanguage.name} ({currentLanguage.nativeName})

            {currentLocation || destination
              ? ` · ${currentLocation || 'Any Stop'} → ${
                  destination || 'Any Destination'
                }`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('languages')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-4 h-4 text-teal-700" />
            <span>{currentLanguage.nativeName}</span>
          </button>

          <button
            type="button"
            onClick={() => onSpeak(latestAssistantMessage)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{languageText.repeat}</span>
          </button>
        </div>
      </section>

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-white rounded-2xl border border-amber-300 p-4 flex items-start gap-3 shadow-sm"
        >
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />

          <div className="text-sm">
            <p className="font-bold text-[#0B1F3A]">
              {languageText.assistantFailed}
            </p>

            <p className="text-slate-600 mt-0.5">
              {errorMessage}
            </p>
          </div>
        </div>
      )}

      {/* Conversation Container */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">

        {/* Conversation Feed */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[460px] overflow-y-auto bg-[#F8FBFF]">

          {messages.map((message) => {
            const isAssistant = message.sender === 'assistant';
            const attachedBuses = matchedBusesMap[message.id];

            return (
              <div
                key={message.id}
                className={`flex flex-col ${
                  isAssistant ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[80%] rounded-2xl p-4 ${
                    isAssistant
                      ? 'bg-white border border-slate-200/90 text-[#0B1F3A] shadow-sm'
                      : 'bg-[#0B1F3A] text-white'
                  }`}
                >
                  {isAssistant && message.routeHint && (
                    <p className="text-xs font-semibold text-teal-700 mb-1.5">
                      {message.routeHint}
                    </p>
                  )}

                  <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                    {message.text}
                  </p>

                  {/* Bus Details */}
                  {attachedBuses && attachedBuses.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {attachedBuses.map((bus) => (
                        <div
                          key={bus.id}
                          className="rounded-xl bg-[#F4F8FC] border border-slate-200/80 p-3 text-xs flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0B1F3A]">
                              Bus {bus.busNumber} · {bus.routeName}
                            </p>

                            <p className="text-slate-600 truncate">
                              {bus.from} → {bus.to}
                            </p>
                          </div>

                          <span className="font-mono-tabular font-bold text-teal-700 shrink-0">
                            {bus.arrivalMinutes !== null
                              ? `${bus.arrivalMinutes} min`
                              : bus.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    className={`mt-3 pt-2 border-t flex items-center justify-between gap-4 text-xs ${
                      isAssistant
                        ? 'border-slate-100 text-slate-500'
                        : 'border-white/15 text-slate-300'
                    }`}
                  >
                    <span className="font-mono-tabular">
                      {message.timestamp}
                    </span>

                    {isAssistant && (
                      <button
                        type="button"
                        onClick={() => onSpeak(message.text)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EBF3FB] hover:bg-teal-600 text-[#0B1F3A] hover:text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{languageText.speak}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl p-4 bg-white border border-slate-200/90 text-[#0B1F3A] shadow-sm inline-flex items-center gap-2.5 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                <span>{languageText.checking}</span>
              </div>
            </div>
          )}
        </div>

        {/* Backend Suggested Questions */}
        <div className="px-5 py-3 bg-white border-t border-slate-100 flex flex-wrap gap-2">

          {isLoadingPrompts && (
            <p className="text-xs text-slate-500">
              {languageText.promptsLoading}
            </p>
          )}

          {!isLoadingPrompts &&
            suggestedQuestions.map((question, index) => (
              <button
                key={`${index}-${question}`}
                type="button"
                disabled={isSending}
                onClick={() => void sendToBackendAssistant(question)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F8FC] hover:bg-[#EBF3FB] border border-slate-200/80 text-xs sm:text-sm font-medium text-[#0B1F3A] transition-colors cursor-pointer disabled:opacity-60"
              >
                {question}
              </button>
            ))}

          {!isLoadingPrompts && suggestedQuestions.length === 0 && (
            <p className="text-xs text-slate-500">
              {languageText.noPrompts}
            </p>
          )}
        </div>

        {/* Voice and Text Input */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 bg-white border-t border-slate-200/80 flex items-center gap-3"
        >
          <button
            type="button"
            disabled={isSending}
            onClick={handleVoiceTap}
            aria-label={
              isListening ? 'Stop voice input' : 'Start voice input'
            }
            className={`min-h-[48px] min-w-[48px] px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
              isListening
                ? 'bg-red-600 text-white'
                : 'bg-[#0B1F3A] hover:bg-[#122D52] text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {languageText.listening}
                </span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-teal-300" />
                <span className="hidden sm:inline">
                  {languageText.tapToSpeak}
                </span>
              </>
            )}
          </button>

          <input
            type="text"
            value={inputValue}
            disabled={isSending}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder={languageText.inputPlaceholder}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-sm sm:text-base text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSending || !inputValue.trim()}
            aria-label={languageText.send}
            className="min-h-[48px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}

            <span className="hidden sm:inline">
              {languageText.send}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
};
