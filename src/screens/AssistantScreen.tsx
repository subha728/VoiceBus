import React, { useEffect, useState } from 'react';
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
  QUICK_ASSISTANT_PROMPTS,
  ScreenId,
} from '../data/transoraData';
import { ApiBus, askAssistant } from '../services/transitApi';

interface AssistantScreenProps {
  currentLanguage: LanguageOption;
  currentLocation: string;
  destination: string;
  onNavigate: (screen: ScreenId) => void;
  onSpeak: (text: string) => void;
}

export const AssistantScreen: React.FC<AssistantScreenProps> = ({
  currentLanguage,
  currentLocation,
  destination,
  onNavigate,
  onSpeak,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: currentLanguage.greetingReply,
      timestamp: 'Just now',
      routeHint: `${currentLanguage.name} (${currentLanguage.nativeName})`,
    },
  ]);
  const [matchedBusesMap, setMatchedBusesMap] = useState<Record<string, ApiBus[]>>({});
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      const hasOnlyGreeting = prev.length === 1 && prev[0].id === 'init-1';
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
      return prev;
    });
  }, [currentLanguage]);

  const sendToBackendAssistant = async (userText: string) => {
    const clean = userText.trim();
    if (!clean || isSending) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: nowLabel,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);
    setErrorMessage(null);

    try {
      const res = await askAssistant({
        message: clean,
        language: currentLanguage.code,
        from: currentLocation || undefined,
        to: destination || undefined,
      });

      const botId = `a-${Date.now() + 1}`;
      const botMsg: ChatMessage = {
        id: botId,
        sender: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        routeHint: res.routeHint ?? 'TRANSORA Assistant',
      };

      if (res.buses && res.buses.length > 0) {
        setMatchedBusesMap((prev) => ({ ...prev, [botId]: res.buses! }));
      }
      setMessages((prev) => [...prev, botMsg]);
      onSpeak(res.reply);
    } catch (err) {
      const friendlyErr =
        err instanceof Error
          ? err.message
          : 'Unable to connect to the TRANSORA assistant service. Please try again.';
      setErrorMessage(friendlyErr);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isSending) return;
    const text = inputValue;
    setInputValue('');
    void sendToBackendAssistant(text);
  };

  const handleSimulatedVoiceTap = () => {
    if (isListening || isSending) {
      setIsListening(false);
      return;
    }
    setIsListening(true);
    window.setTimeout(() => {
      setIsListening(false);
      const voiceQuery =
        currentLocation && destination
          ? `Which bus goes from ${currentLocation} to ${destination}?`
          : 'When is the next bus arriving?';
      void sendToBackendAssistant(voiceQuery);
    }, 1400);
  };

  const latestAssistantMessage =
    [...messages].reverse().find((m) => m.sender === 'assistant')?.text ??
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
            Connected to live transit assistant in {currentLanguage.name} ({currentLanguage.nativeName})
            {currentLocation || destination
              ? ` · ${currentLocation || 'Any Stop'} → ${destination || 'Any Destination'}`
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
            <span>Repeat Reply</span>
          </button>
        </div>
      </section>

      {/* Friendly Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="bg-white rounded-2xl border border-amber-300 p-4 flex items-start gap-3 shadow-sm"
        >
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-[#0B1F3A]">Assistant Request Failed</p>
            <p className="text-slate-600 mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Main Conversation Container */}
      <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
        {/* Conversation Feed */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[460px] overflow-y-auto bg-[#F8FBFF]">
          {messages.map((msg) => {
            const isAssistant = msg.sender === 'assistant';
            const attachedBuses = matchedBusesMap[msg.id];
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[80%] rounded-2xl p-4 ${
                    isAssistant
                      ? 'bg-white border border-slate-200/90 text-[#0B1F3A] shadow-sm'
                      : 'bg-[#0B1F3A] text-white'
                  }`}
                >
                  {isAssistant && msg.routeHint && (
                    <p className="text-xs font-semibold text-teal-700 mb-1.5">
                      {msg.routeHint}
                    </p>
                  )}
                  <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                    {msg.text}
                  </p>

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
                            {bus.arrivalMinutes !== null ? `${bus.arrivalMinutes} min` : bus.status}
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
                    <span className="font-mono-tabular">{msg.timestamp}</span>
                    {isAssistant && (
                      <button
                        type="button"
                        onClick={() => onSpeak(msg.text)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EBF3FB] hover:bg-teal-600 text-[#0B1F3A] hover:text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl p-4 bg-white border border-slate-200/90 text-[#0B1F3A] shadow-sm inline-flex items-center gap-2.5 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                <span>Checking live transit information...</span>
              </div>
            </div>
          )}
        </div>

        {/* Quick Questions Bar */}
        <div className="px-5 py-3 bg-white border-t border-slate-100 flex flex-wrap gap-2">
          {QUICK_ASSISTANT_PROMPTS.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={isSending}
              onClick={() => void sendToBackendAssistant(item.label)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F8FC] hover:bg-[#EBF3FB] border border-slate-200/80 text-xs sm:text-sm font-medium text-[#0B1F3A] transition-colors cursor-pointer disabled:opacity-60"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Voice Mic & Text Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 bg-white border-t border-slate-200/80 flex items-center gap-3"
        >
          <button
            type="button"
            disabled={isSending}
            onClick={handleSimulatedVoiceTap}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            className={`min-h-[48px] min-w-[48px] px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
              isListening
                ? 'bg-red-600 text-white'
                : 'bg-[#0B1F3A] hover:bg-[#122D52] text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                <span className="hidden sm:inline">Listening...</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-teal-300" />
                <span className="hidden sm:inline">Tap to Speak</span>
              </>
            )}
          </button>

          <input
            type="text"
            value={inputValue}
            disabled={isSending}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={`Ask in ${currentLanguage.name} (e.g., Next bus arrival or route)...`}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-200 text-sm sm:text-base text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSending || !inputValue.trim()}
            aria-label="Send message"
            className="min-h-[48px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>
    </div>
  );
};
