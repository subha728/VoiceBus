import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Globe,
  HelpCircle,
  Home,
  Mic,
  PhoneCall,
  Route,
  Settings,
} from 'lucide-react';
import { TransoraLogo } from './components/TransoraLogo';
import { VoiceAnnouncementBar } from './components/VoiceAnnouncementBar';
import {
  INDIAN_LANGUAGES,
  LanguageCode,
  ScreenId,
  TextSizeOption,
  VoiceSpeedOption,
  VoiceToneOption,
} from './data/transoraData';
import { useVoiceAnnouncement } from './hooks/useVoiceAnnouncement';
import { AssistantScreen } from './screens/AssistantScreen';
import { HelpAboutScreen } from './screens/HelpAboutScreen';
import { HomeScreen } from './screens/HomeScreen';
import { KeypadScreen } from './screens/KeypadScreen';
import { LanguageScreen } from './screens/LanguageScreen';
import { RoutesScreen } from './screens/RoutesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  ApiBus,
  ApiRoute,
  extractUniqueStops,
  getBuses,
  getRoutes,
} from './services/transitApi';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [selectedLanguageCode, setSelectedLanguageCode] = useState<LanguageCode>('en');
  const [currentLocation, setCurrentLocation] = useState<string>('');
  const [destination, setDestination] = useState<string>('');

  // Live backend transit state
  const [allBuses, setAllBuses] = useState<ApiBus[]>([]);
  const [allRoutes, setAllRoutes] = useState<ApiRoute[]>([]);
  const [isLoadingTransit, setIsLoadingTransit] = useState<boolean>(true);
  const [transitError, setTransitError] = useState<string | null>(null);

  // Accessibility & Voice preferences
  const [textSize, setTextSize] = useState<TextSizeOption>('standard');
  const [voiceSpeed, setVoiceSpeed] = useState<VoiceSpeedOption>('clear');
  const [voiceTone, setVoiceTone] = useState<VoiceToneOption>('warm-female');
  const [elderlyMode, setElderlyMode] = useState<boolean>(false);
  const [autoRepeat, setAutoRepeat] = useState<boolean>(true);
  const [voiceNavigationEnabled, setVoiceNavigationEnabled] = useState<boolean>(true);

  const currentLanguage = useMemo(() => {
    return (
      INDIAN_LANGUAGES.find((l) => l.code === selectedLanguageCode) ?? INDIAN_LANGUAGES[0]
    );
  }, [selectedLanguageCode]);

  const {
    lastAnnouncement,
    setLastAnnouncement,
    isSpeaking,
    speak,
    repeatLast,
    stopSpeaking,
  } = useVoiceAnnouncement(selectedLanguageCode, voiceSpeed, elderlyMode);

  const loadTransitData = useCallback(async () => {
    setIsLoadingTransit(true);
    setTransitError(null);

    const [routesResult, busesResult] = await Promise.allSettled([
      getRoutes(),
      getBuses(),
    ]);

    const routesData = routesResult.status === 'fulfilled' ? routesResult.value : [];
    const busesData = busesResult.status === 'fulfilled' ? busesResult.value : [];

    setAllRoutes(routesData);
    setAllBuses(busesData);

    if (routesResult.status === 'rejected' && busesResult.status === 'rejected') {
      const err = busesResult.reason ?? routesResult.reason;
      setTransitError(
        err instanceof Error
          ? err.message
          : 'Unable to load transit routes and buses from the server.'
      );
    } else if (busesData.length > 0) {
      const first = busesData[0];
      const arrivalPhrase =
        first.arrivalMinutes !== null
          ? `arrives in ${first.arrivalMinutes} minutes`
          : `is ${first.status}`;
      setLastAnnouncement(
        `Bus ${first.busNumber} (${first.routeName}) ${arrivalPhrase}.`
      );
    }

    setIsLoadingTransit(false);
  }, [setLastAnnouncement]);

  useEffect(() => {
    void loadTransitData();
  }, [loadTransitData]);

  // Unique available bus stops extracted dynamically from /api/routes and /api/buses
  const availableStops = useMemo(() => {
    return extractUniqueStops(allRoutes, allBuses);
  }, [allRoutes, allBuses]);

  // Sync global font-scale class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('text-scale-standard', 'text-scale-large', 'text-scale-xlarge');
    const effectiveScale: TextSizeOption =
      elderlyMode && textSize === 'standard' ? 'xlarge' : textSize;
    root.classList.add(`text-scale-${effectiveScale}`);
  }, [textSize, elderlyMode]);

  const handleSelectLanguage = (code: LanguageCode) => {
    setSelectedLanguageCode(code);
    const langObj = INDIAN_LANGUAGES.find((l) => l.code === code) ?? INDIAN_LANGUAGES[0];
    setLastAnnouncement(langObj.sampleAnnouncement);
  };

  const handleToggleElderlyMode = () => {
    setElderlyMode((prev) => {
      const next = !prev;
      if (next) {
        setTextSize('xlarge');
        setVoiceSpeed('slow');
        speak(
          'Elderly-friendly interface enabled. Text size is enlarged and voice announcements are set to a calm pace.'
        );
      } else {
        setTextSize('standard');
        setVoiceSpeed('clear');
      }
      return next;
    });
  };

  const handleNavigate = (screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const desktopNavItems: Array<{ id: ScreenId; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'routes', label: 'Routes' },
    { id: 'assistant', label: 'Assistant' },
    { id: 'languages', label: 'Languages' },
    { id: 'settings', label: 'Settings' },
  ];

  const mobileTabItems: Array<{ id: ScreenId; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'routes', label: 'Routes', icon: Route },
    { id: 'assistant', label: 'Assistant', icon: Mic },
    { id: 'keypad', label: 'Dial 318', icon: PhoneCall },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FC] text-[#0B1F3A]">
      {/* Desktop Top Navigation Bar */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <TransoraLogo size="sm" />
          </button>

          <nav aria-label="Primary Navigation" className="flex items-center gap-6">
            {desktopNavItems.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`min-h-[44px] px-1 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-teal-600 text-[#0B1F3A]'
                      : 'border-transparent text-slate-600 hover:text-[#0B1F3A] hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('keypad')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScreen === 'keypad'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-teal-600 hover:bg-teal-700 text-white shadow-sm'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              <span>Service 318</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Top App Bar */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNavigate('home')}
          className="text-left shrink-0 cursor-pointer"
        >
          <TransoraLogo size="sm" />
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('languages')}
            aria-label="Choose Language"
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl text-xs font-bold text-[#0B1F3A] hover:bg-[#EBF3FB] inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-teal-700" />
            <span className="uppercase">{currentLanguage.code}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('help')}
            aria-label="Help and About TRANSORA"
            className="min-h-[44px] min-w-[44px] rounded-xl text-[#0B1F3A] hover:bg-[#EBF3FB] inline-flex items-center justify-center cursor-pointer"
          >
            <HelpCircle className="w-5 h-5 text-[#0B1F3A]" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12 space-y-6">
        <VoiceAnnouncementBar
          announcement={lastAnnouncement}
          isSpeaking={isSpeaking}
          onRepeat={repeatLast}
          onStop={stopSpeaking}
          elderlyMode={elderlyMode}
        />

        {activeScreen === 'home' && (
          <HomeScreen
            currentLanguage={currentLanguage}
            currentLocation={currentLocation}
            destination={destination}
            buses={allBuses}
            isLoading={isLoadingTransit}
            errorMessage={transitError}
            elderlyMode={elderlyMode}
            onNavigate={handleNavigate}
            onRepeatAnnouncement={repeatLast}
            onToggleElderlyMode={handleToggleElderlyMode}
            onRetryLoad={() => void loadTransitData()}
          />
        )}

        {activeScreen === 'routes' && (
          <RoutesScreen
            currentLocation={currentLocation}
            destination={destination}
            availableStops={availableStops}
            allBuses={allBuses}
            allRoutes={allRoutes}
            isInitialLoading={isLoadingTransit}
            initialError={transitError}
            onChangeLocation={setCurrentLocation}
            onChangeDestination={setDestination}
            onReloadAll={loadTransitData}
            onSpeak={speak}
          />
        )}

        {activeScreen === 'assistant' && (
          <AssistantScreen
            currentLanguage={currentLanguage}
            currentLocation={currentLocation}
            destination={destination}
            onNavigate={handleNavigate}
            onSpeak={speak}
          />
        )}

        {activeScreen === 'keypad' && (
          <KeypadScreen
            currentLanguage={currentLanguage}
            onSpeak={speak}
            onStopSpeak={stopSpeaking}
          />
        )}

        {activeScreen === 'languages' && (
          <LanguageScreen
            selectedLanguageCode={selectedLanguageCode}
            onSelectLanguage={handleSelectLanguage}
            onSpeak={speak}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsScreen
            selectedLanguageCode={selectedLanguageCode}
            textSize={textSize}
            voiceSpeed={voiceSpeed}
            voiceTone={voiceTone}
            elderlyMode={elderlyMode}
            autoRepeat={autoRepeat}
            voiceNavigationEnabled={voiceNavigationEnabled}
            onSelectLanguage={handleSelectLanguage}
            onChangeTextSize={setTextSize}
            onChangeVoiceSpeed={setVoiceSpeed}
            onChangeVoiceTone={setVoiceTone}
            onToggleElderlyMode={handleToggleElderlyMode}
            onToggleAutoRepeat={() => setAutoRepeat((p) => !p)}
            onToggleVoiceNavigation={() => setVoiceNavigationEnabled((p) => !p)}
            onNavigate={handleNavigate}
            onSpeak={speak}
          />
        )}

        {activeScreen === 'help' && <HelpAboutScreen onNavigate={handleNavigate} />}
      </main>

      {/* Clean Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-6 text-sm text-slate-600">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#0B1F3A]">TRANSORA</span>
            <span aria-hidden="true">·</span>
            <span>Smart Travel. Simple Journey.</span>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('languages')}
              className="hover:text-[#0B1F3A] font-medium cursor-pointer"
            >
              Languages ({currentLanguage.nativeName})
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('keypad')}
              className="hover:text-[#0B1F3A] font-medium cursor-pointer"
            >
              Service Code 318
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('help')}
              className="hover:text-[#0B1F3A] font-semibold text-teal-700 cursor-pointer"
            >
              Help & About TRANSORA
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobileTabItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeScreen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavigate(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-[#0B1F3A]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
