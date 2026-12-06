import React from 'react';
import {
  Accessibility,
  Globe,
  HelpCircle,
  Sliders,
  Type,
  Volume2,
} from 'lucide-react';
import {
  INDIAN_LANGUAGES,
  LanguageCode,
  LanguageOption,
  ScreenId,
  TextSizeOption,
  VoiceSpeedOption,
  VoiceToneOption,
} from '../data/transoraData';

interface SettingsScreenProps {
  selectedLanguageCode: LanguageCode;
  textSize: TextSizeOption;
  voiceSpeed: VoiceSpeedOption;
  voiceTone: VoiceToneOption;
  elderlyMode: boolean;
  autoRepeat: boolean;
  voiceNavigationEnabled: boolean;
  onSelectLanguage: (code: LanguageCode) => void;
  onChangeTextSize: (size: TextSizeOption) => void;
  onChangeVoiceSpeed: (speed: VoiceSpeedOption) => void;
  onChangeVoiceTone: (tone: VoiceToneOption) => void;
  onToggleElderlyMode: () => void;
  onToggleAutoRepeat: () => void;
  onToggleVoiceNavigation: () => void;
  onNavigate: (screen: ScreenId) => void;
  onSpeak: (text: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  selectedLanguageCode,
  textSize,
  voiceSpeed,
  voiceTone,
  elderlyMode,
  autoRepeat,
  voiceNavigationEnabled,
  onSelectLanguage,
  onChangeTextSize,
  onChangeVoiceSpeed,
  onChangeVoiceTone,
  onToggleElderlyMode,
  onToggleAutoRepeat,
  onToggleVoiceNavigation,
  onNavigate,
  onSpeak,
}) => {
  const currentLang: LanguageOption =
    INDIAN_LANGUAGES.find((l) => l.code === selectedLanguageCode) ?? INDIAN_LANGUAGES[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
            Settings & Accessibility
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Personalize your language, spoken voice speed, and comfortable reading size.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('help')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-teal-700" />
          <span>Help & About TRANSORA</span>
        </button>
      </section>

      {/* Elderly-Friendly Highlight Card */}
      <section className="bg-[#0B1F3A] text-white rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 text-teal-300 flex items-center justify-center shrink-0">
            <Accessibility className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold">Elderly-Friendly Interface</h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              Enlarges interface text, boosts button legibility, slows voice announcements to a
              calm pace, and keeps Repeat Announcement within easy reach.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={elderlyMode}
          onClick={onToggleElderlyMode}
          className={`min-h-[48px] px-5 py-2.5 rounded-xl font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            elderlyMode
              ? 'bg-teal-500 hover:bg-teal-400 text-[#0B1F3A]'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          {elderlyMode ? 'Elderly Mode: ON' : 'Enable Elderly Mode'}
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Language & Text Size Card */}
        <section className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                <Globe className="w-5 h-5 text-teal-600" />
                <span>Language Preference</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('languages')}
                className="text-xs font-semibold text-teal-700 hover:underline min-h-[36px] cursor-pointer"
              >
                Open Full Grid
              </button>
            </div>

            <select
              aria-label="Preferred Language"
              value={selectedLanguageCode}
              onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#F4F8FC] border border-slate-300 text-sm font-semibold text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {INDIAN_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} — {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
              <Type className="w-5 h-5 text-teal-600" />
              <span>Text Size Preference</span>
            </h2>
            <p className="text-xs text-slate-600">
              Adjust font scaling across routes, timings, and assistant messages.
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'large', label: 'Large' },
                  { id: 'xlarge', label: 'Extra Large' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTextSize(opt.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                    textSize === opt.id
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-[#F4F8FC] text-[#0B1F3A] border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Voice Preferences Card */}
        <section className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-teal-600" />
              <span>Voice & Announcement Preferences</span>
            </h2>
            <button
              type="button"
              onClick={() => onSpeak(currentLang.sampleAnnouncement)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Voice</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">Speech Speed</p>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'slow', label: 'Slow Pace' },
                  { id: 'clear', label: 'Clear' },
                  { id: 'normal', label: 'Normal' },
                ] as const
              ).map((spd) => (
                <button
                  key={spd.id}
                  type="button"
                  onClick={() => onChangeVoiceSpeed(spd.id)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                    voiceSpeed === spd.id
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-[#F4F8FC] text-[#0B1F3A] border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {spd.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-600">Voice Profile</p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'warm-female', label: 'Warm Female' },
                  { id: 'calm-male', label: 'Calm Male' },
                ] as const
              ).map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onChangeVoiceTone(tone.id)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                    voiceTone === tone.id
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : 'bg-[#F4F8FC] text-[#0B1F3A] border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <label className="flex items-center justify-between gap-4 min-h-[44px] cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  Auto-Repeat Arrival Announcements
                </p>
                <p className="text-xs text-slate-500">
                  Plays next bus alerts twice for clarity at busy stations
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoRepeat}
                onChange={onToggleAutoRepeat}
                className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 min-h-[44px] cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  Voice-Based Walking Guidance
                </p>
                <p className="text-xs text-slate-500">
                  Speaks bay numbers and turn directions automatically
                </p>
              </div>
              <input
                type="checkbox"
                checked={voiceNavigationEnabled}
                onChange={onToggleVoiceNavigation}
                className="w-5 h-5 accent-teal-600 rounded cursor-pointer"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
