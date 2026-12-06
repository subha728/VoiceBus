import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bus,
  Clock,
  Compass,
  Globe,
  HeartHandshake,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  Route,
} from 'lucide-react';
import { TransoraLogo } from '../components/TransoraLogo';
import { LanguageOption, ScreenId } from '../data/transoraData';
import { ApiBus } from '../services/transitApi';

interface HomeScreenProps {
  currentLanguage: LanguageOption;
  currentLocation: string;
  destination: string;
  buses: ApiBus[];
  isLoading: boolean;
  errorMessage: string | null;
  elderlyMode: boolean;
  onNavigate: (screen: ScreenId) => void;
  onRepeatAnnouncement: () => void;
  onToggleElderlyMode: () => void;
  onRetryLoad: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  currentLanguage,
  currentLocation,
  destination,
  buses,
  isLoading,
  errorMessage,
  elderlyMode,
  onNavigate,
  onRepeatAnnouncement,
  onToggleElderlyMode,
  onRetryLoad,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const featuredBus = buses[0] ?? null;

  const featureCards: Array<{
    id: string;
    title: string;
    description: string;
    actionLabel: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'ai-voice',
      title: 'Multilingual AI Voice Assistant',
      description:
        'Ask naturally about buses, stops, or delays in your preferred Indian language.',
      actionLabel: 'Open Assistant',
      icon: <Mic className="w-5 h-5" />,
      onClick: () => onNavigate('assistant'),
    },
    {
      id: 'bus-routes',
      title: 'Bus Route Information',
      description:
        'Browse live routes, stops, timetables, and boarding platforms from the transit server.',
      actionLabel: 'Explore Routes',
      icon: <Route className="w-5 h-5" />,
      onClick: () => onNavigate('routes'),
    },
    {
      id: 'next-bus',
      title: 'Bus Timings and Next Bus',
      description:
        'Check live arrival countdowns, departure times, and service status.',
      actionLabel: 'View Timings',
      icon: <Clock className="w-5 h-5" />,
      onClick: () => onNavigate('routes'),
    },
    {
      id: 'location-dest',
      title: 'Current Location and Destination',
      description:
        'Search available stops with From and To dropdowns to find matching buses.',
      actionLabel: 'Search Buses',
      icon: <MapPin className="w-5 h-5" />,
      onClick: () => onNavigate('routes'),
    },
    {
      id: 'voice-nav',
      title: 'Voice-Based Navigation',
      description:
        'Receive clear spoken stop guidance and arrival announcements.',
      actionLabel: 'Start Guidance',
      icon: <Navigation className="w-5 h-5" />,
      onClick: () => onNavigate('routes'),
    },
    {
      id: 'elderly-ui',
      title: 'Elderly-Friendly Interface',
      description:
        'Switch to extra-large typography, high-contrast buttons, and calm speech pacing.',
      actionLabel: elderlyMode ? 'Enabled · Adjust' : 'Enable Mode',
      icon: <HeartHandshake className="w-5 h-5" />,
      onClick: onToggleElderlyMode,
    },
    {
      id: 'repeat-voice',
      title: 'Repeat Voice Announcement',
      description:
        'Replay the latest arrival or boarding announcement anytime with one tap.',
      actionLabel: 'Replay Now',
      icon: <RotateCcw className="w-5 h-5" />,
      onClick: onRepeatAnnouncement,
    },
    {
      id: 'indian-languages',
      title: 'Multiple Indian Language Support',
      description:
        'Switch effortlessly across English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, and Marathi.',
      actionLabel: `${currentLanguage.nativeName} · Change`,
      icon: <Globe className="w-5 h-5" />,
      onClick: () => onNavigate('languages'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <TransoraLogo size="lg" showTagline />

              <div className="space-y-3 pt-2">
                <p className="text-sm font-semibold text-teal-700 tracking-tight">
                  {currentLanguage.nativeName} · Transit Companion
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0B1F3A] leading-tight text-balance">
                  {currentLanguage.welcomeTitle}
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  {currentLanguage.welcomeSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('routes')}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-base inline-flex items-center gap-2.5 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('keypad')}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] font-semibold text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4 text-teal-700" />
                <span>Service 318</span>
              </button>
            </div>
          </div>

          {/* Right Bus Illustration Column */}
          <div className="lg:col-span-6 bg-[#EBF3FB] relative min-h-[260px] sm:min-h-[320px] flex items-center justify-center">
            {!imgFailed ? (
              <img
                src="/src/assets/images/transora_bus_hero_1796540513826.jpg"
                alt="Modern navy blue and teal TRANSORA smart city bus with navigation waves"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EBF3FB] to-[#D6E7F8]">
                <div className="w-20 h-20 rounded-2xl bg-[#0B1F3A] text-teal-400 flex items-center justify-center shadow-md mb-4">
                  <Bus className="w-10 h-10" />
                </div>
                <p className="font-display font-bold text-lg text-[#0B1F3A]">
                  TRANSORA Smart City Transit
                </p>
                <p className="text-sm text-slate-600 mt-1">Smart Travel. Simple Journey.</p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column Quick Journey Summary Strip (Live API Data) */}
        <div className="border-t border-slate-200/80 bg-[#F8FBFF]">
          {isLoading ? (
            <div className="p-4 sm:px-6 flex items-center gap-3 text-sm text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-teal-600 shrink-0" />
              <span>Loading live bus routes and stops from transit server...</span>
            </div>
          ) : errorMessage ? (
            <div className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={onRetryLoad}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-teal-500 text-xs font-semibold text-[#0B1F3A] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-teal-700" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
              <div className="p-4 sm:px-6 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">From Stop</p>
                  <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                    {currentLocation || featuredBus?.from || 'Select origin stop'}
                  </p>
                </div>
              </div>

              <div className="p-4 sm:px-6 flex items-start gap-3">
                <Compass className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">To Destination</p>
                  <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                    {destination || featuredBus?.to || 'Select destination'}
                  </p>
                </div>
              </div>

              <div className="p-4 sm:px-6 flex items-start gap-3">
                <Bus className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Featured Live Bus</p>
                  <p className="text-sm font-semibold text-[#0B1F3A] font-mono-tabular truncate">
                    {featuredBus
                      ? `Bus ${featuredBus.busNumber} · ${
                          featuredBus.arrivalMinutes !== null
                            ? `${featuredBus.arrivalMinutes} min`
                            : featuredBus.status
                        }`
                      : `${buses.length} active buses`}
                  </p>
                </div>
              </div>

              <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Status</p>
                  <p className="text-sm font-semibold text-teal-700 truncate">
                    {featuredBus ? featuredBus.status : 'Ready'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('routes')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-teal-500 text-xs font-semibold text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search Buses
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8 Main Feature Cards Grid */}
      <section aria-labelledby="features-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="features-heading"
              className="font-display text-2xl font-bold text-[#0B1F3A]"
            >
              Designed for Calm, Accessible Transit
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Connected to live bus schedules, route search, and multilingual voice guidance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('help')}
            className="text-sm font-semibold text-teal-700 hover:text-teal-800 hover:underline self-start sm:self-auto min-h-[44px] inline-flex items-center cursor-pointer"
          >
            Help & About TRANSORA
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featureCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="group text-left bg-white hover:bg-[#FAFCFF] rounded-2xl border border-slate-200/90 hover:border-teal-400 p-5 shadow-sm transition-all flex flex-col justify-between gap-4 min-h-[168px] cursor-pointer"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[#EBF3FB] group-hover:bg-teal-600 text-[#0B1F3A] group-hover:text-white flex items-center justify-center transition-colors">
                  {card.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-base text-[#0B1F3A] leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold text-teal-700">
                <span>{card.actionLabel}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
