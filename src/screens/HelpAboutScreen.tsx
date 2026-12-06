import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  HeartHandshake,
  Mic,
  PhoneCall,
  Route,
} from 'lucide-react';
import { TransoraLogo } from '../components/TransoraLogo';
import { FAQ_ITEMS, ScreenId } from '../data/transoraData';

interface HelpAboutScreenProps {
  onNavigate: (screen: ScreenId) => void;
}

export const HelpAboutScreen: React.FC<HelpAboutScreenProps> = ({ onNavigate }) => {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  return (
    <div className="space-y-6">
      {/* About TRANSORA Hero Card */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-4">
          <TransoraLogo size="lg" showTagline />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] pt-1">
            About TRANSORA
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            TRANSORA is an accessible, multilingual public transit companion built to make daily
            city bus travel effortless for every commuter, first-time traveler, and senior
            citizen. By combining conversational AI voice guidance, live route schedules, and
            instant Service 318 dial access, TRANSORA turns complex bus terminals into calm,
            predictable journeys.
          </p>
        </div>

        <div className="lg:col-span-4 bg-[#F4F8FC] rounded-2xl border border-slate-200/80 p-5 space-y-3">
          <p className="text-xs font-semibold text-teal-700">Quick Actions</p>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>Try AI Voice Assistant</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('keypad')}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#122D52] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-teal-300" />
            <span>Open Keypad 318</span>
          </button>
        </div>
      </section>

      {/* How to Use Guide */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF3FB] text-[#0B1F3A] flex items-center justify-center">
            <Globe className="w-5 h-5 text-teal-700" />
          </div>
          <h2 className="font-display font-bold text-base text-[#0B1F3A]">
            Pick Your Language
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Choose from 8 Indian languages so route announcements and assistant responses feel
            natural.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF3FB] text-[#0B1F3A] flex items-center justify-center">
            <Route className="w-5 h-5 text-teal-700" />
          </div>
          <h2 className="font-display font-bold text-base text-[#0B1F3A]">
            Check Routes & Bays
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pick your current location and destination to view next bus countdowns, fares, and
            walking steps.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF3FB] text-[#0B1F3A] flex items-center justify-center">
            <PhoneCall className="w-5 h-5 text-teal-700" />
          </div>
          <h2 className="font-display font-bold text-base text-[#0B1F3A]">
            Dial Code 318
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Use the Service Keypad for direct voice helpline prompts with clear numbered options.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF3FB] text-[#0B1F3A] flex items-center justify-center">
            <HeartHandshake className="w-5 h-5 text-teal-700" />
          </div>
          <h2 className="font-display font-bold text-base text-[#0B1F3A]">
            Enable Elderly Mode
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Visit Settings to activate extra-large readable text and calm-paced voice
            announcements.
          </p>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
          Frequently Asked Questions
        </h2>

        <div className="divide-y divide-slate-200/80">
          {FAQ_ITEMS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id} className="py-3 first:pt-0 last:pb-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="w-full min-h-[48px] py-2 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display font-semibold text-base text-[#0B1F3A]">
                    {faq.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-teal-700 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="text-sm text-slate-600 leading-relaxed pb-2 pr-8">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
