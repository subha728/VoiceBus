
import { buildApiUrl } from '../config/apiConfig';
import { LanguageCode } from '../data/transoraData';

export interface StopTimetableEntry {
  stopName: string;
  landmark?: string;
  departureTime: string;
  arrivalTime: string;
  platform?: string;
}

export interface ApiBus {
  id: string;
  busNumber: string;
  routeName: string;
  from: string;
  to: string;
  stops: string[];
  arrivalMinutes: number | null;
  status: string;
  departureTime: string;
  arrivalTime: string;
  frequency?: string;
  fare?: string | number;
  bay?: string;
  busType?: string;
  timetable: StopTimetableEntry[];
}

export interface ApiRoute {
  id: string;
  routeNumber: string;
  name: string;
  from: string;
  to: string;
  stops: string[];
  departureTime?: string;
  arrivalTime?: string;
}

export interface ApiArrivalInfo {
  busNumber: string;
  arrivalMinutes: number | null;
  status: string;
  nextStop?: string;
  bay?: string;
  updatedAt?: string;
  message?: string;
}

export interface ApiAssistantResponse {
  reply: string;
  routeHint?: string;
  buses?: ApiBus[];
}

export class ApiRequestError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = buildApiUrl(path);

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiRequestError(
      'Unable to reach the TRANSORA transit server. Please ensure the backend service is running and try again.'
    );
  }

  let payload: unknown = null;

  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const responseText = await response.text().catch(() => '');
    payload = responseText ? { message: responseText } : null;
  }

  if (!response.ok) {
    const obj =
      payload && typeof payload === 'object'
        ? (payload as Record<string, unknown>)
        : {};

    const serverMessage = asString(
      obj.error ?? obj.message ?? obj.english ?? obj.tamil,
      `Request failed with status ${response.status}.`
    );

    throw new ApiRequestError(serverMessage, response.status);
  }

  return payload as T;
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return fallback;
}

function asNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const match = value.match(/\d+/);
    if (match) return Number(match[0]);
  }

  return null;
}

function extractStops(raw: Record<string, unknown>): string[] {
  const candidate = raw.stops ?? raw.stopList ?? raw.routeStops;

  if (!Array.isArray(candidate)) return [];

  return candidate
    .map((item) => {
      if (typeof item === 'string') return item.trim();

      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;

        return asString(
          obj.name ?? obj.stopName ?? obj.stop ?? obj.title
        );
      }

      return '';
    })
    .filter(Boolean);
}

function extractTimetable(
  raw: Record<string, unknown>,
  stops: string[]
): StopTimetableEntry[] {
  const rawTable = raw.timetable ?? raw.schedule ?? raw.timings;

  if (Array.isArray(rawTable) && rawTable.length > 0) {
    return rawTable
      .map((entry, idx): StopTimetableEntry | null => {
        if (!entry || typeof entry !== 'object') return null;

        const obj = entry as Record<string, unknown>;

        const stopName = asString(
          obj.stopName ?? obj.stop ?? obj.name ?? stops[idx],
          `Stop ${idx + 1}`
        );

        return {
          stopName,
          landmark: asString(obj.landmark) || undefined,
          departureTime: asString(
            obj.departureTime ?? obj.departure ?? obj.departs ?? obj.time,
            '—'
          ),
          arrivalTime: asString(
            obj.arrivalTime ?? obj.arrival ?? obj.arrives ?? obj.time,
            '—'
          ),
          platform: asString(obj.platform ?? obj.bay) || undefined,
        };
      })
      .filter((item): item is StopTimetableEntry => item !== null);
  }

  if (
    Array.isArray(raw.stops) &&
    raw.stops.some((stop) => stop && typeof stop === 'object')
  ) {
    return raw.stops
      .map((item, idx): StopTimetableEntry | null => {
        if (!item || typeof item !== 'object') return null;

        const obj = item as Record<string, unknown>;

        return {
          stopName: asString(
            obj.name ?? obj.stopName ?? obj.stop,
            `Stop ${idx + 1}`
          ),
          landmark: asString(obj.landmark) || undefined,
          departureTime: asString(
            obj.departureTime ?? obj.departure ?? obj.time,
            '—'
          ),
          arrivalTime: asString(
            obj.arrivalTime ?? obj.arrival ?? obj.eta,
            '—'
          ),
          platform: asString(obj.platform ?? obj.bay) || undefined,
        };
      })
      .filter((item): item is StopTimetableEntry => item !== null);
  }

  const busDep = asString(
    raw.departureTime ?? raw.departure ?? raw.startTime
  );

  const busArr = asString(
    raw.arrivalTime ?? raw.arrival ?? raw.endTime
  );

  if (stops.length > 0) {
    return stops.map((stopName, idx) => ({
      stopName,
      departureTime:
        idx === 0
          ? busDep || 'Scheduled'
          : idx === stops.length - 1
            ? 'Terminus'
            : 'Via Stop',
      arrivalTime:
        idx === 0
          ? 'Origin'
          : idx === stops.length - 1
            ? busArr || 'Scheduled'
            : 'En Route',
    }));
  }

  if (busDep || busArr) {
    return [
      {
        stopName: asString(
          raw.from ?? raw.origin ?? raw.source,
          'Origin'
        ),
        departureTime: busDep || '—',
        arrivalTime: 'Origin',
      },
      {
        stopName: asString(
          raw.to ?? raw.destination,
          'Destination'
        ),
        departureTime: 'Terminus',
        arrivalTime: busArr || '—',
      },
    ];
  }

  return [];
}

function normalizeBus(item: unknown, index = 0): ApiBus | null {
  if (!item || typeof item !== 'object') return null;

  const raw = item as Record<string, unknown>;
  const stops = extractStops(raw);

  const busNumber = asString(
    raw.busNumber ??
      raw.number ??
      raw.bus_number ??
      raw.routeNumber ??
      raw.code,
    `BUS-${index + 1}`
  );

  const from = asString(
    raw.from ?? raw.origin ?? raw.source,
    stops[0] ?? 'Origin'
  );

  const to = asString(
    raw.to ?? raw.destination,
    stops.length > 0 ? stops[stops.length - 1] : 'Destination'
  );

  const routeName = asString(
    raw.routeName ?? raw.route ?? raw.name,
    `${from} → ${to}`
  );

  const arrivalMinutes = asNumberOrNull(
    raw.arrivalMinutes ??
      raw.arrivalMins ??
      raw.etaMinutes ??
      raw.eta ??
      raw.nextBusInMins
  );

  const status = asString(
    raw.status ?? raw.liveStatus ?? raw.state,
    'On Time'
  );

  const departureTime = asString(
    raw.departureTime ?? raw.departure ?? raw.startTime,
    '—'
  );

  const arrivalTime = asString(
    raw.arrivalTime ?? raw.arrival ?? raw.endTime,
    '—'
  );

  return {
    id: asString(raw.id ?? raw._id, `${busNumber}-${index}`),
    busNumber,
    routeName,
    from,
    to,
    stops: stops.length > 0 ? stops : [from, to].filter(Boolean),
    arrivalMinutes,
    status,
    departureTime,
    arrivalTime,
    frequency: asString(raw.frequency ?? raw.frequencyMins) || undefined,
    fare:
      typeof raw.fare === 'number' || typeof raw.fare === 'string'
        ? raw.fare
        : typeof raw.fareInr === 'number'
          ? raw.fareInr
          : undefined,
    bay: asString(raw.bay ?? raw.platform) || undefined,
    busType: asString(raw.busType ?? raw.type) || undefined,
    timetable: extractTimetable(
      raw,
      stops.length > 0 ? stops : [from, to].filter(Boolean)
    ),
  };
}

function normalizeRoute(item: unknown, index = 0): ApiRoute | null {
  if (!item || typeof item !== 'object') return null;

  const raw = item as Record<string, unknown>;
  const stops = extractStops(raw);

  const routeNumber = asString(
    raw.routeNumber ?? raw.busNumber ?? raw.number ?? raw.code,
    `R-${index + 1}`
  );

  const from = asString(
    raw.from ?? raw.origin ?? raw.source,
    stops[0] ?? ''
  );

  const to = asString(
    raw.to ?? raw.destination,
    stops.length > 0 ? stops[stops.length - 1] : ''
  );

  return {
    id: asString(raw.id ?? raw._id, `route-${routeNumber}-${index}`),
    routeNumber,
    name: asString(
      raw.name ?? raw.routeName ?? raw.route,
      `${from} → ${to}`
    ),
    from,
    to,
    stops,
    departureTime:
      asString(raw.departureTime ?? raw.departure) || undefined,
    arrivalTime:
      asString(raw.arrivalTime ?? raw.arrival) || undefined,
  };
}

function unwrapList(payload: unknown, keys: string[]): unknown[] {
  if (Array.isArray(payload)) return payload;

  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;

    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as unknown[];
      }
    }

    if (obj.data && typeof obj.data === 'object') {
      const nested = obj.data as Record<string, unknown>;

      if (Array.isArray(obj.data)) return obj.data;

      for (const key of keys) {
        if (Array.isArray(nested[key])) {
          return nested[key] as unknown[];
        }
      }
    }
  }

  return [];
}

function unwrapObject(
  payload: unknown,
  keys: string[]
): Record<string, unknown> | null {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    return null;
  }

  const obj = payload as Record<string, unknown>;

  for (const key of keys) {
    if (
      obj[key] &&
      typeof obj[key] === 'object' &&
      !Array.isArray(obj[key])
    ) {
      return obj[key] as Record<string, unknown>;
    }
  }

  return obj;
}

// ROUTES

export async function getRoutes(): Promise<ApiRoute[]> {
  const payload = await fetchJson<unknown>('/api/routes');

  const rawList = unwrapList(payload, [
    'routes',
    'data',
    'items',
    'results',
  ]);

  return rawList
    .map((item, idx) => normalizeRoute(item, idx))
    .filter((route): route is ApiRoute => route !== null);
}

// BUSES

export async function getBuses(): Promise<ApiBus[]> {
  const payload = await fetchJson<unknown>('/api/buses');

  const rawList = unwrapList(payload, [
    'buses',
    'data',
    'items',
    'results',
  ]);

  return rawList
    .map((item, idx) => normalizeBus(item, idx))
    .filter((bus): bus is ApiBus => bus !== null);
}

// UNIQUE BUS STOPS

export function extractUniqueStops(
  routes: ApiRoute[],
  buses: ApiBus[]
): string[] {
  const routeStops = routes.flatMap((route) => route.stops || []);
  const busStops = buses.flatMap((bus) => bus.stops || []);

  return [
    ...new Set(
      [...routeStops, ...busStops]
        .map((stop) => stop.trim())
        .filter(Boolean)
    ),
  ];
}

// BUS DETAILS

export async function getBusByNumber(
  busNumber: string
): Promise<ApiBus | null> {
  const encoded = encodeURIComponent(busNumber.trim());

  const payload = await fetchJson<unknown>(
    `/api/buses/${encoded}`
  );

  const obj = unwrapObject(payload, ['bus', 'data', 'result']);

  return obj ? normalizeBus(obj) : null;
}

// BUS ARRIVAL

export async function getBusArrival(
  busNumber: string
): Promise<ApiArrivalInfo> {
  const encoded = encodeURIComponent(busNumber.trim());

  const payload = await fetchJson<unknown>(
    `/api/buses/${encoded}/arrival`
  );

  const obj = unwrapObject(payload, [
    'arrival',
    'data',
    'bus',
  ]) ?? {};

  return {
    busNumber: asString(
      obj.busNumber ?? obj.number,
      busNumber
    ),
    arrivalMinutes: asNumberOrNull(
      obj.arrivalMinutes ??
        obj.arrivalMins ??
        obj.etaMinutes ??
        obj.eta ??
        obj.minutes
    ),
    status: asString(
      obj.status ?? obj.liveStatus,
      'On Time'
    ),
    nextStop:
      asString(obj.nextStop ?? obj.currentStop ?? obj.stop) ||
      undefined,
    bay: asString(obj.bay ?? obj.platform) || undefined,
    updatedAt:
      asString(obj.updatedAt ?? obj.timestamp) || undefined,
    message:
      asString(obj.message ?? obj.announcement) || undefined,
  };
}

// SEARCH BUSES BY STARTING POINT AND DESTINATION

export async function searchBuses(
  from: string,
  to: string
): Promise<ApiBus[]> {
  const params = new URLSearchParams();

  if (from.trim()) params.set('from', from.trim());
  if (to.trim()) params.set('to', to.trim());

  const payload = await fetchJson<unknown>(
    `/api/search?${params.toString()}`
  );

  const rawList = unwrapList(payload, [
    'buses',
    'routes',
    'results',
    'data',
    'matches',
  ]);

  return rawList
    .map((item, idx) => normalizeBus(item, idx))
    .filter((bus): bus is ApiBus => bus !== null);
}

// SEARCH BUSES BY DESTINATION

export async function searchByDestination(
  destination: string
): Promise<ApiBus[]> {
  const params = new URLSearchParams({
    destination: destination.trim(),
  });

  const payload = await fetchJson<unknown>(
    `/api/search-destination?${params.toString()}`
  );

  const rawList = unwrapList(payload, [
    'buses',
    'routes',
    'results',
    'data',
    'matches',
  ]);

  return rawList
    .map((item, idx) => normalizeBus(item, idx))
    .filter((bus): bus is ApiBus => bus !== null);
}

// ASSISTANT RESPONSE

export async function askAssistant(params: {
  message: string;
  language: LanguageCode;
  from?: string;
  to?: string;
}): Promise<ApiAssistantResponse> {
  const payload = await fetchJson<unknown>('/api/assistant', {
    method: 'POST',
    body: JSON.stringify({
      // "question" is supported by the current Express backend.
      question: params.message,
      message: params.message,
      query: params.message,
      language: params.language,
      from: params.from,
      to: params.to,
    }),
  });

  if (typeof payload === 'string') {
    return { reply: payload };
  }

  const obj =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {};

  const languageCode = String(params.language).toLowerCase();
  const isTamil =
    languageCode === 'ta' ||
    languageCode.startsWith('ta-') ||
    languageCode.includes('tamil');

  // Prefer the response matching the language selected in the app.
  const selectedReply = isTamil
    ? obj.tamil ?? obj.reply ?? obj.response ?? obj.answer
    : obj.english ?? obj.reply ?? obj.response ?? obj.answer;

  const reply = asString(
    selectedReply ?? obj.message ?? obj.text,
    isTamil
      ? 'போக்குவரத்து விவரங்களைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
      : 'Unable to get transit details. Please try again.'
  );

  const routeHint =
    asString(obj.routeHint ?? obj.intent ?? obj.busNumber) ||
    undefined;

  const rawBuses = unwrapList(obj, [
    'buses',
    'results',
    'matchedBuses',
  ]);

  const buses = rawBuses
    .map((item, idx) => normalizeBus(item, idx))
    .filter((bus): bus is ApiBus => bus !== null);

  return {
    reply,
    routeHint,
    buses: buses.length > 0 ? buses : undefined,
  };
}

// ASSISTANT SUGGESTED QUESTIONS
// These questions are fetched from the backend, not hardcoded here.

export async function getAssistantPrompts(
  language: LanguageCode
): Promise<string[]> {
  const params = new URLSearchParams({
    language: String(language),
  });

  const payload = await fetchJson<unknown>(
    `/api/assistant/prompts?${params.toString()}`
  );

  const obj =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {};

  const candidates = Array.isArray(payload)
    ? payload
    : obj.questions ??
      obj.prompts ??
      obj.suggestions ??
      obj.data;

  if (!Array.isArray(candidates)) return [];

  return candidates
    .map((item) => {
      if (typeof item === 'string') return item.trim();

      if (item && typeof item === 'object') {
        const prompt = item as Record<string, unknown>;

        return asString(
          prompt.question ?? prompt.text ?? prompt.label
        );
      }

      return '';
    })
    .filter(Boolean);
}

