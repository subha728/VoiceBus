import React from 'react';
import { RotateCcw, Square, Volume2 } from 'lucide-react';

interface VoiceAnnouncementBarProps {
  announcement: string;
  isSpeaking: boolean;
  onRepeat: () => void;
  onStop: () => void;
  elderlyMode?: boolean;
}

export const VoiceAnnouncementBar: React.FC<VoiceAnnouncementBarProps> = ({
  announcement,
  isSpeaking,
  onRepeat,
  onStop,
  elderlyMode = false,
}) => {
  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isSpeaking
          ? 'bg-[#0B1F3A] text-white border-[#1B3F70] shadow-md'
          : 'bg-white text-[#0B1F3A] border-slate-200/90 shadow-sm'
      } px-4 py-3 sm:px-5`}
      role="region"
      aria-label="Voice Announcement Controls"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isSpeaking ? 'bg-teal-500 text-[#0B1F3A]' : 'bg-[#EBF3FB] text-teal-700'
            }`}
          >
            {isSpeaking ? (
              <div className="flex items-center gap-0.5 h-4" aria-hidden="true">
                <span className="w-1 h-full bg-current rounded-full animate-voice-bar" />
                <span
                  className="w-1 h-full bg-current rounded-full animate-voice-bar"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-1 h-full bg-current rounded-full animate-voice-bar"
                  style={{ animationDelay: '0.3s' }}
                />
              </div>
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <p
              className={`text-xs font-semibold ${
                isSpeaking ? 'text-teal-300' : 'text-teal-700'
              }`}
            >
              {isSpeaking ? 'Speaking Announcement' : 'Latest Voice Announcement'}
            </p>
            <p
              className={`${
                elderlyMode ? 'text-base' : 'text-sm'
              } leading-snug line-clamp-2 ${isSpeaking ? 'text-slate-100' : 'text-slate-700'}`}
            >
              {announcement}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSpeaking ? (
            <button
              type="button"
              onClick={onStop}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>Stop Audio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRepeat}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Repeat Announcement</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
