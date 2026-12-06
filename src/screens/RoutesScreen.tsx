import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Bus,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Search,
  Volume2,
} from 'lucide-react';
import { SearchableStopDropdown } from '../components/SearchableStopDropdown';
import {
  ApiArrivalInfo,
  ApiBus,
  ApiRoute,
  getBusArrival,
  getBusByNumber,
  searchBuses,
  searchByDestination,
} from '../services/transitApi';

interface RoutesScreenProps {
  currentLocation: string;
  destination: string;
  availableStops: string[];
  allBuses: ApiBus[];
  allRoutes: ApiRoute[];
  isInitialLoading: boolean;
  initialError: string | null;
  onChangeLocation: (location: string) => void;
  onChangeDestination: (destination: string) => void;
  onReloadAll: () => Promise<void>;
  onSpeak: (text: string) => void;
}

export const RoutesScreen: React.FC<RoutesScreenProps> = ({
  currentLocation,
  destination,
  availableStops,
  allBuses,
  allRoutes,
  isInitialLoading,
  initialError,
  onChangeLocation,
  onChangeDestination,
  onReloadAll,
  onSpeak,
}) => {
  const [displayedBuses, setDisplayedBuses] = useState<ApiBus[]>(allBuses);
  const [selectedBus, setSelectedBus] = useState<ApiBus | null>(allBuses[0] ?? null);
  const [arrivalInfo, setArrivalInfo] = useState<ApiArrivalInfo | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Sync displayed buses when initial backend buses load
  useEffect(() => {
    if (!hasSearched) {
      setDisplayedBuses(allBuses);
      if (allBuses.length > 0 && !selectedBus) {
        setSelectedBus(allBuses[0]);
      }
    }
  }, [allBuses, hasSearched, selectedBus]);

  const loadBusDetails = async (bus: ApiBus) => {
    setSelectedBus(bus);
    setIsDetailLoading(true);
    setDetailError(null);
    try {
      const [detailData, arrivalData] = await Promise.all([
        getBusByNumber(bus.busNumber),
        getBusArrival(bus.busNumber),
      ]);
      if (detailData) {
        setSelectedBus(detailData);
      }
      setArrivalInfo(arrivalData);
    } catch (err) {
      setArrivalInfo({
        busNumber: bus.busNumber,
        arrivalMinutes: bus.arrivalMinutes,
        status: bus.status,
      });
      setDetailError(
        err instanceof Error
          ? err.message
          : 'Could not refresh live arrival time for this bus.'
      );
    } finally {
      setIsDetailLoading(false);
    }
  };

  // Load initial arrival details when first bus appears
  useEffect(() => {
    if (selectedBus && !arrivalInfo && !isDetailLoading && !detailError) {
      void loadBusDetails(selectedBus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBus?.busNumber]);

  const handleSwap = () => {
    const prev = currentLocation;
    onChangeLocation(destination);
    onChangeDestination(prev);
  };

  const handleSearchBuses = async () => {
    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const fromVal = currentLocation.trim();
      const toVal = destination.trim();

      let results: ApiBus[] = [];
      if (fromVal && toVal) {
        results = await searchBuses(fromVal, toVal);
      } else if (toVal) {
        results = await searchByDestination(toVal);
      } else if (fromVal) {
        results = await searchBuses(fromVal, '');
      } else {
        await onReloadAll();
        setHasSearched(false);
        setIsSearching(false);
        return;
      }

      setDisplayedBuses(results);
      if (results.length > 0) {
        void loadBusDetails(results[0]);
        onSpeak(
          `Found ${results.length} bus${results.length === 1 ? '' : 'es'}. Bus ${
            results[0].busNumber
          } arrives in ${
            results[0].arrivalMinutes !== null
              ? `${results[0].arrivalMinutes} minutes`
              : results[0].status
          }.`
        );
      } else {
        setSelectedBus(null);
        setArrivalInfo(null);
      }
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : 'Unable to search buses right now. Please try again.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleShowAllBuses = async () => {
    setHasSearched(false);
    setSearchError(null);
    onChangeLocation('');
    onChangeDestination('');
    setDisplayedBuses(allBuses);
    if (allBuses.length > 0) {
      void loadBusDetails(allBuses[0]);
    } else {
      await onReloadAll();
    }
  };

  const handleSpeakBus = (bus: ApiBus) => {
    const minsText =
      bus.arrivalMinutes !== null
        ? `arrives in ${bus.arrivalMinutes} minutes`
        : `status is ${bus.status}`;
    onSpeak(
      `Bus ${bus.busNumber}, ${bus.routeName}, ${minsText}. Departure at ${bus.departureTime}, arrival at ${bus.arrivalTime}. Stops include ${bus.stops.join(', ')}.`
    );
  };

  const renderStatusBadge = (status: string) => {
    const normalized = status.toLowerCase();
    const isDelayed = normalized.includes('delay') || normalized.includes('late');
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
          isDelayed ? 'text-amber-700' : 'text-teal-700'
        }`}
      >
        {isDelayed ? (
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{status}</span>
      </span>
    );
  };

  const activeError = searchError || initialError;
  const activeLoading = isInitialLoading || isSearching;

  return (
    <div className="space-y-6">
      {/* Search & Filter Panel */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              Bus Routes, Search & Timetable
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Choose your From and To bus stops to view matching buses, arrival minutes, status,
              and schedules ({allRoutes.length} routes · {allBuses.length} buses loaded).
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleShowAllBuses()}
            disabled={activeLoading}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-700" />
            <span>Show All Buses ({allBuses.length})</span>
          </button>
        </div>

        {/* From & To Searchable Dropdowns + Search Buses CTA */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-[#F4F8FC] p-4 rounded-2xl border border-slate-200/70">
          <div className="md:col-span-4">
            <SearchableStopDropdown
              id="from-stop-dropdown"
              label="From Stop"
              icon={<MapPin className="w-3.5 h-3.5 text-teal-600" />}
              value={currentLocation}
              options={availableStops}
              placeholder="Select Stop"
              disabled={isInitialLoading}
              onChange={onChangeLocation}
            />
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap From and To stops"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-white border border-slate-300 hover:border-teal-500 text-[#0B1F3A] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowUpDown className="w-4 h-4 text-teal-700" />
            </button>
          </div>

          <div className="md:col-span-4">
            <SearchableStopDropdown
              id="to-stop-dropdown"
              label="To Destination"
              icon={<Navigation className="w-3.5 h-3.5 text-teal-600" />}
              value={destination}
              options={availableStops}
              placeholder="Select Stop"
              disabled={isInitialLoading}
              onChange={onChangeDestination}
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => void handleSearchBuses()}
              disabled={activeLoading}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Search Buses</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Friendly Error Banner */}
      {activeError && (
        <section
          role="alert"
          className="bg-white rounded-2xl border border-amber-300 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-display font-bold text-sm text-[#0B1F3A]">
                Transit Connection Issue
              </p>
              <p className="text-sm text-slate-600 mt-0.5">{activeError}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (hasSearched ? void handleSearchBuses() : void onReloadAll())}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#122D52] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </section>
      )}

      {/* Loading Indicator */}
      {activeLoading && (
        <section className="bg-white rounded-3xl border border-slate-200/90 p-10 shadow-sm flex flex-col items-center justify-center text-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          <p className="font-display font-bold text-base text-[#0B1F3A]">
            {isSearching ? 'Searching matching buses...' : 'Loading live routes and buses...'}
          </p>
          <p className="text-sm text-slate-500">
            Fetching schedule, stops, and arrival minutes from the TRANSORA backend.
          </p>
        </section>
      )}

      {/* Bus Results + Detailed Timetable */}
      {!activeLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Bus Result Cards */}
          <div className="lg:col-span-6 space-y-3">
            {displayedBuses.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/90 p-8 text-center shadow-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EBF3FB] text-[#0B1F3A] flex items-center justify-center mx-auto">
                  <Bus className="w-6 h-6 text-teal-700" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  No Matching Buses Found
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {hasSearched
                    ? `No direct buses matched ${
                        currentLocation ? `from ${currentLocation} ` : ''
                      }${destination ? `to ${destination}` : ''}. Try selecting different stops or view all buses.`
                    : 'No buses are currently returned by the backend server.'}
                </p>
                <button
                  type="button"
                  onClick={() => void handleShowAllBuses()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>View All Available Buses</span>
                </button>
              </div>
            ) : (
              displayedBuses.map((bus) => {
                const isSelected = selectedBus?.busNumber === bus.busNumber;
                const liveMins =
                  isSelected && arrivalInfo
                    ? arrivalInfo.arrivalMinutes
                    : bus.arrivalMinutes;
                const liveStatus =
                  isSelected && arrivalInfo ? arrivalInfo.status : bus.status;

                return (
                  <div
                    key={`${bus.id}-${bus.busNumber}`}
                    className={`rounded-2xl border p-5 transition-all bg-white ${
                      isSelected
                        ? 'border-teal-600 ring-2 ring-teal-500/20 shadow-sm'
                        : 'border-slate-200/90 hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => void loadBusDetails(bus)}
                        className="text-left flex items-start gap-3.5 min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="w-14 h-14 rounded-xl bg-[#0B1F3A] text-white flex flex-col items-center justify-center shrink-0">
                          <span className="text-[10px] font-medium text-teal-300">BUS</span>
                          <span className="font-mono-tabular font-bold text-base leading-none px-1 truncate max-w-full">
                            {bus.busNumber}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <h2 className="font-display font-bold text-base text-[#0B1F3A] truncate">
                            {bus.routeName}
                          </h2>
                          <p className="text-xs text-slate-600 truncate">
                            {bus.from} → {bus.to}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                            <span>{bus.stops.length} stops</span>
                            <span aria-hidden="true">·</span>
                            {renderStatusBadge(liveStatus)}
                          </div>
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <p className="font-mono-tabular text-xl font-bold text-teal-700">
                          {liveMins !== null ? `${liveMins} min` : 'Live'}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {bus.departureTime !== '—' ? `Dep ${bus.departureTime}` : 'Scheduled'}
                        </p>
                      </div>
                    </div>

                    {/* Stops Sequence Summary */}
                    {bus.stops.length > 0 && (
                      <p className="mt-3 text-xs text-slate-600 leading-relaxed bg-[#F8FBFF] rounded-xl px-3 py-2 border border-slate-100">
                        <span className="font-semibold text-[#0B1F3A]">Stops: </span>
                        {bus.stops.join(' → ')}
                      </p>
                    )}

                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-600 font-mono-tabular">
                        {bus.departureTime !== '—' || bus.arrivalTime !== '—'
                          ? `${bus.departureTime} – ${bus.arrivalTime}`
                          : 'View full timetable'}
                        {bus.fare ? ` · Fare ₹${bus.fare}` : ''}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSpeakBus(bus)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4 text-teal-700" />
                          <span>Announce</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void loadBusDetails(bus)}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'bg-teal-600 text-white'
                              : 'bg-[#0B1F3A] hover:bg-[#122D52] text-white'
                          }`}
                        >
                          {isSelected ? 'Timetable Open' : 'View Timetable'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Timetable & Live Arrival Panel */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-6">
            {!selectedBus ? (
              <div className="py-12 text-center space-y-2">
                <Clock className="w-8 h-8 text-teal-600 mx-auto" />
                <p className="font-display font-bold text-base text-[#0B1F3A]">
                  Select a Bus for Timetable & Live Arrival
                </p>
                <p className="text-sm text-slate-500">
                  Tap any bus card on the left to inspect departure and arrival times.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-teal-700 font-mono-tabular">
                        Bus {selectedBus.busNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      {renderStatusBadge(arrivalInfo?.status ?? selectedBus.status)}
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#0B1F3A] mt-1">
                      {selectedBus.routeName}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      {selectedBus.from} → {selectedBus.to}
                      {selectedBus.bay ? ` · ${selectedBus.bay}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void loadBusDetails(selectedBus)}
                      disabled={isDetailLoading}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EBF3FB] hover:bg-[#DCEAF8] text-[#0B1F3A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-teal-700 ${
                          isDetailLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Refresh Arrival</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSpeakBus(selectedBus)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Speak</span>
                    </button>
                  </div>
                </div>

                {/* Live Arrival Summary Row */}
                <div className="grid grid-cols-3 gap-3 bg-[#F4F8FC] rounded-2xl p-4 border border-slate-200/70">
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Next Arrival</p>
                    <p className="font-mono-tabular text-lg font-bold text-teal-700 mt-0.5">
                      {(arrivalInfo?.arrivalMinutes ?? selectedBus.arrivalMinutes) !== null
                        ? `${arrivalInfo?.arrivalMinutes ?? selectedBus.arrivalMinutes} min`
                        : 'Scheduled'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Departure</p>
                    <p className="font-mono-tabular text-lg font-bold text-[#0B1F3A] mt-0.5">
                      {selectedBus.departureTime}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Final Arrival</p>
                    <p className="font-mono-tabular text-lg font-bold text-[#0B1F3A] mt-0.5">
                      {selectedBus.arrivalTime}
                    </p>
                  </div>
                </div>

                {detailError && (
                  <p className="text-xs text-amber-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{detailError}</span>
                  </p>
                )}

                {/* Timetable Display: Departure & Arrival Times */}
                <div className="space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-teal-600" />
                    <span>Route Timetable (Departure & Arrival Times)</span>
                  </h3>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F8FBFF] border-b border-slate-200/80 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">Stop Name</th>
                          <th className="py-3 px-3 text-right">Arrival</th>
                          <th className="py-3 px-4 text-right">Departure</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {selectedBus.timetable.map((entry, idx) => (
                          <tr
                            key={`${entry.stopName}-${idx}`}
                            className="hover:bg-[#FAFCFF] transition-colors"
                          >
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#0B1F3A]">{entry.stopName}</p>
                              {(entry.landmark || entry.platform) && (
                                <p className="text-xs text-slate-500">
                                  {[entry.landmark, entry.platform].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                              {entry.arrivalTime}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-teal-700 whitespace-nowrap">
                              {entry.departureTime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
