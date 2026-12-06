import React, { useEffect, useState } from 'react';
import {
  Delete,
  Loader2,
  Phone,
  PhoneOff,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { LanguageOption } from '../data/transoraData';
import { getBusArrival, getBusByNumber } from '../services/transitApi';

interface KeypadScreenProps {
  currentLanguage: LanguageOption;
  onSpeak: (text: string) => void;
  onStopSpeak: () => void;
}

const KEYPAD_KEYS = [
  { digit: '1', sub: 'Timings' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: 'Tone' },
  { digit: '0', sub: 'Help' },
  { digit: '#', sub: 'Repeat' },
];

export const KeypadScreen: React.FC<KeypadScreenProps> = ({
  currentLanguage,
  onSpeak,
  onStopSpeak,
}) => {
  const [dialedCode, setDialedCode] = useState('318');
  const [inCall, setInCall] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [callTranscript, setCallTranscript] = useState('');
  const [liveRouteLine, setLiveRouteLine] = useState('');
  const [liveArrivalLine, setLiveArrivalLine] = useState('');

  useEffect(() => {
    if (!inCall) {
      setCallSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [inCall]);

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleDigitPress = (digit: string) => {
    if (dialedCode.length >= 8) return;
    setDialedCode((prev) => prev + digit);
  };

  const handleBackspace = () => {
    setDialedCode((prev) => prev.slice(0, -1));
  };

  const handleResetTo318 = () => {
    setDialedCode('318');
  };

  const handleStartCall = async () => {
    const code = dialedCode.trim() || '318';
    setDialedCode(code);
    setInCall(true);
    setIsConnecting(true);

    try {
      const [busData, arrivalData] = await Promise.all([
        getBusByNumber(code).catch(() => null),
        getBusArrival(code).catch(() => null),
      ]);

      if (busData || arrivalData) {
        const mins = arrivalData?.arrivalMinutes ?? busData?.arrivalMinutes;
        const status = arrivalData?.status ?? busData?.status ?? 'Active';
        const routeText = busData
          ? `Bus ${busData.busNumber} (${busData.routeName}) from ${busData.from} to ${busData.to}.`
          : `Service code ${code}.`;
        const arrivalText =
          mins !== null && mins !== undefined
            ? `Arriving in ${mins} minutes (${status}).`
            : `Current status: ${status}.`;

        setLiveRouteLine(routeText);
        setLiveArrivalLine(arrivalText);
        const fullPrompt = `Connected to TRANSORA Service ${code}. ${routeText} ${arrivalText}`;
        setCallTranscript(fullPrompt);
        onSpeak(fullPrompt);
      } else {
        const fallback = `Connected to TRANSORA Transit Helpline ${code} in ${currentLanguage.name}. ${currentLanguage.sampleAnnouncement}`;
        setLiveRouteLine(currentLanguage.navigationReply);
        setLiveArrivalLine(currentLanguage.nextBusReply);
        setCallTranscript(fallback);
        onSpeak(fallback);
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleEndCall = () => {
    setInCall(false);
    setIsConnecting(false);
    setCallTranscript('');
    onStopSpeak();
  };

  const handleIvrChoice = (option: 1 | 2 | 3) => {
    let text = liveArrivalLine || currentLanguage.nextBusReply;
    if (option === 2) {
      text = liveRouteLine || currentLanguage.navigationReply;
    } else if (option === 3) {
      text = callTranscript || currentLanguage.sampleAnnouncement;
    }
    setCallTranscript(text);
    onSpeak(text);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
          Service Keypad · Code 318
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Dial service code 318 or any bus number and tap CALL to hear live arrival information
          in {currentLanguage.nativeName}.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Tactile Keypad Card */}
        <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm max-w-md w-full mx-auto lg:max-w-none">
          {!inCall ? (
            <div className="space-y-5">
              {/* Digital Code Display */}
              <div className="bg-[#F4F8FC] rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-teal-700">
                    {dialedCode === '318'
                      ? 'TRANSORA Transit Helpline Code'
                      : 'Bus / Service Code'}
                  </p>
                  <p
                    className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-widest mt-1 min-h-[42px]"
                    aria-live="polite"
                  >
                    {dialedCode || '—'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetTo318}
                    className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 hover:border-teal-500 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                  >
                    Code 318
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Delete last digit"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-[#0B1F3A] flex items-center justify-center cursor-pointer"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* 3x4 Keypad Grid */}
              <div className="grid grid-cols-3 gap-3">
                {KEYPAD_KEYS.map((item) => (
                  <button
                    key={item.digit}
                    type="button"
                    onClick={() => handleDigitPress(item.digit)}
                    className="min-h-[64px] rounded-2xl bg-[#F8FBFF] hover:bg-[#EBF3FB] active:scale-[0.98] border border-slate-200/90 flex flex-col items-center justify-center transition-all cursor-pointer"
                  >
                    <span className="font-mono-tabular text-2xl font-bold text-[#0B1F3A] leading-none">
                      {item.digit}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 mt-1">
                      {item.sub}
                    </span>
                  </button>
                ))}
              </div>

              {/* Prominent CALL Button */}
              <button
                type="button"
                onClick={() => void handleStartCall()}
                className="w-full min-h-[56px] rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white font-display font-bold text-lg inline-flex items-center justify-center gap-3 shadow-sm transition-all cursor-pointer"
              >
                <Phone className="w-5 h-5" />
                <span>CALL {dialedCode || '318'}</span>
              </button>
            </div>
          ) : (
            /* Active Voice Call View */
            <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-teal-300">
                    {isConnecting ? 'Connecting...' : 'Connected · TRANSORA Voice Line'}
                  </p>
                  <h2 className="font-display text-2xl font-bold mt-1">
                    Service {dialedCode}
                  </h2>
                </div>
                <span className="font-mono-tabular text-base font-semibold text-teal-300">
                  {formatDuration(callSeconds)}
                </span>
              </div>

              <div className="bg-white/10 rounded-2xl p-4 space-y-2 border border-white/15">
                <p className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
                  {isConnecting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>Spoken Transit Prompt ({currentLanguage.nativeName})</span>
                </p>
                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  {isConnecting
                    ? 'Fetching live bus information from transit server...'
                    : callTranscript}
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-300">
                  Tap an automated service option:
                </p>
                <button
                  type="button"
                  onClick={() => handleIvrChoice(1)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-left text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  1 · Live Bus Arrival & Status
                </button>
                <button
                  type="button"
                  onClick={() => handleIvrChoice(2)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-left text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  2 · Route Stops & Guidance
                </button>
                <button
                  type="button"
                  onClick={() => handleIvrChoice(3)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-left text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-teal-300" />
                  <span>3 · Repeat Last Announcement</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleEndCall}
                className="w-full min-h-[52px] rounded-2xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <PhoneOff className="w-5 h-5" />
                <span>End Call</span>
              </button>
            </div>
          )}
        </section>

        {/* Right: Quick Instructions & Service Code Info */}
        <section className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              How Service Code 318 Works
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Designed for rapid one-tap access and elderly passengers, dialing{' '}
              <span className="font-mono-tabular font-bold text-[#0B1F3A]">318</span> or any
              active bus number queries the live arrival service and speaks status updates aloud.
            </p>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-slate-200/70">
                <p className="text-sm font-bold text-[#0B1F3A]">
                  1. Verify or Dial a Bus Code
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Code 318 is pre-entered by default. You may dial any bus number available in
                  your city routes.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-slate-200/70">
                <p className="text-sm font-bold text-[#0B1F3A]">
                  2. Tap CALL for Live Voice Updates
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Fetches real arrival minutes and status from the transit backend and reads it
                  in {currentLanguage.name}.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F4F8FC] border border-slate-200/70">
                <p className="text-sm font-bold text-[#0B1F3A]">
                  3. Use Options 1, 2, or 3 Anytime
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Replay arrival updates or hear route details as many times as needed.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
