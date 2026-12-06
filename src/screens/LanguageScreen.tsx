import React from 'react';
import { Check, Globe, Volume2 } from 'lucide-react';
import {
  INDIAN_LANGUAGES,
  LanguageCode,
  LanguageOption,
} from '../data/transoraData';

interface LanguageScreenProps {
  selectedLanguageCode: LanguageCode;
  onSelectLanguage: (code: LanguageCode) => void;
  onSpeak: (text: string) => void;
}

export const LanguageScreen: React.FC<LanguageScreenProps> = ({
  selectedLanguageCode,
  onSelectLanguage,
  onSpeak,
}) => {
  const activeLanguage: LanguageOption =
    INDIAN_LANGUAGES.find((l) => l.code === selectedLanguageCode) ?? INDIAN_LANGUAGES[0];

  const handleChoose = (lang: LanguageOption) => {
    onSelectLanguage(lang.code);
    onSpeak(lang.sampleAnnouncement);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
            Language Selection
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Choose your preferred Indian language for voice announcements, AI assistant replies,
            and travel greetings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSpeak(activeLanguage.sampleAnnouncement)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Listen in {activeLanguage.name}</span>
        </button>
      </section>

      {/* Active Preview Card */}
      <section className="bg-[#0B1F3A] text-white rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            <span>Active Announcement Preview · {activeLanguage.nativeName}</span>
          </p>
          <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
            {activeLanguage.sampleAnnouncement}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSpeak(activeLanguage.sampleAnnouncement)}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#0B1F3A] font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>Play Sample</span>
        </button>
      </section>

      {/* 8 Indian Languages Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {INDIAN_LANGUAGES.map((lang) => {
          const isSelected = lang.code === selectedLanguageCode;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleChoose(lang)}
              className={`text-left rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer ${
                isSelected
                  ? 'bg-white border-teal-600 ring-2 ring-teal-500/25 shadow-sm'
                  : 'bg-white border-slate-200/90 hover:border-teal-400 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-xl font-bold text-[#0B1F3A]">
                    {lang.nativeName}
                  </p>
                  <p className="text-sm font-semibold text-slate-700 mt-0.5">{lang.name}</p>
                </div>

                {isSelected && (
                  <span className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">{lang.region}</span>
                <span className="font-semibold text-teal-700">
                  {isSelected ? 'Active' : 'Select'}
                </span>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
