
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// --------------------------------------------------
// MIDDLEWARE
// --------------------------------------------------

app.use(express.json());


app.use((req, res, next) => {
    const allowedOrigins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://voicebus-1.vercel.app"
    ];

    const origin = req.headers.origin;

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});


app.use(express.static(path.join(__dirname, "public")));

// --------------------------------------------------
// LOAD BUS DATA
// --------------------------------------------------

const DATA_PATH = path.join(__dirname, "bus_data.json");

let busData;

try {
    busData = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));

    if (!busData || !Array.isArray(busData.buses)) {
        throw new Error("Invalid bus_data.json structure");
    }
} catch (error) {
    console.error("Error loading bus_data.json:", error.message);
    process.exit(1);
}

const buses = busData.buses;

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

function clean(value) {
    return String(value ?? "").trim().replace(/\s+/g, " ");
}

function normalize(value) {
    return clean(value).toLowerCase();
}

function getLanguage(language) {
    const value = normalize(language);

    if (
        value === "hi" ||
        value.startsWith("hi-") ||
        value.includes("hindi") ||
        value.includes("हिन्दी") ||
        value.includes("हिंदी")
    ) {
        return "hi";
    }

    if (
        value === "ta" ||
        value.startsWith("ta-") ||
        value.includes("tamil") ||
        value.includes("தமிழ்")
    ) {
        return "ta";
    }

    return "en";
}

// Supports plain strings and multilingual objects.
function getLocalized(value, language = "en") {
    const lang = getLanguage(language);

    if (value === null || value === undefined) {
        return "";
    }

    if (typeof value === "object" && !Array.isArray(value)) {
        return clean(
            value[lang] ||
            value.en ||
            value.ta ||
            value.hi ||
            ""
        );
    }

    return clean(value);
}

// Returns all language versions of a stop.
function getAliases(value) {
    if (value === null || value === undefined) {
        return [];
    }

    if (typeof value === "object" && !Array.isArray(value)) {
        return [
            ...new Set(
                Object.values(value)
                    .map(item => clean(item))
                    .filter(Boolean)
            )
        ];
    }

    const text = clean(value);
    return text ? [text] : [];
}

function sameText(a, b) {
    return normalize(a) === normalize(b);
}

// Compares stop names across English, Tamil and Hindi.
function sameStop(a, b) {
    const aliasesA = getAliases(a);
    const aliasesB = getAliases(b);

    return aliasesA.some(first =>
        aliasesB.some(second => sameText(first, second))
    );
}

function getCanonicalStop(stop) {
    return getLocalized(stop, "en");
}

// Gets a stop's localized name using its canonical English name.
function getLocalizedStop(stopName, language = "en") {
    const stop = getAllStops().find(item =>
        sameText(getCanonicalStop(item), stopName)
    );

    return stop ? getLocalized(stop, language) : clean(stopName);
}

// Removes all seat-related information.
function removeSeatInformation(bus) {
    const cleanedBus = { ...bus };

    delete cleanedBus.vacant_seats;
    delete cleanedBus.total_seats;
    delete cleanedBus.seats;

    return cleanedBus;
}

// --------------------------------------------------
// STOP HELPERS
// --------------------------------------------------

function getAllStops() {
    const stops = new Map();

    buses.forEach(bus => {
        (bus.stops || []).forEach(stop => {
            const canonical = getCanonicalStop(stop);

            if (canonical && !stops.has(normalize(canonical))) {
                stops.set(normalize(canonical), stop);
            }
        });
    });

    return [...stops.values()];
}

// Matches English, Tamil or Hindi stop names.
function getValidStop(input) {
    if (!input) return null;

    const matched = getAllStops().find(stop =>
        getAliases(stop).some(alias => sameText(alias, input))
    );

    return matched ? getCanonicalStop(matched) : null;
}

// IMPORTANT FIX:
// Buses without a status field are included.
// This supports the current sample bus_data.json.
function getRunningBuses() {
    return buses.filter(bus => {
        if (!bus.status) {
            return true;
        }

        const status = normalize(bus.status);

        return ["running", "available", "active"].includes(status);
    });
}

function findMatchingBuses(from, to) {
    return getRunningBuses().filter(bus => {
        const stops = bus.stops || [];

        const fromIndex = stops.findIndex(stop =>
            sameStop(stop, from)
        );

        const toIndex = stops.findIndex(stop =>
            sameStop(stop, to)
        );

        return (
            fromIndex !== -1 &&
            toIndex !== -1 &&
            fromIndex < toIndex
        );
    });
}

function getIntermediateStops(bus, from, to, language = "en") {
    const stops = bus.stops || [];

    const fromIndex = stops.findIndex(stop =>
        sameStop(stop, from)
    );

    const toIndex = stops.findIndex(stop =>
        sameStop(stop, to)
    );

    if (
        fromIndex === -1 ||
        toIndex === -1 ||
        fromIndex >= toIndex
    ) {
        return [];
    }

    return stops
        .slice(fromIndex, toIndex + 1)
        .map(stop => getLocalized(stop, language));
}

// --------------------------------------------------
// RESPONSE HELPERS
// --------------------------------------------------

function createResponse(
    intent,
    english,
    tamil,
    language = "en",
    additionalData = {},
    hindi = english
) {
    const selectedLanguage = getLanguage(language);

    return {
        intent,
        ...additionalData,
        english,
        tamil,
        hindi,
        reply:
            selectedLanguage === "hi"
                ? hindi
                : selectedLanguage === "ta"
                    ? tamil
                    : english
    };
}

function errorResponse(
    intent,
    english,
    tamil,
    language = "en",
    hindi = english
) {
    return createResponse(
        intent,
        english,
        tamil,
        language,
        {},
        hindi
    );
}

// --------------------------------------------------
// NUMBER AND TIME HELPERS
// --------------------------------------------------

function convertIndianDigits(value) {
    const digits = {
        "०": "0",
        "१": "1",
        "२": "2",
        "३": "3",
        "४": "4",
        "५": "5",
        "६": "6",
        "७": "7",
        "८": "8",
        "९": "9"
    };

    return String(value).replace(/[०-९]/g, digit => digits[digit]);
}

function parseTime(value) {
    if (!value) return null;

    let input = convertIndianDigits(clean(value)).toUpperCase();

    input = input
        .replace(/A\.M\./g, "AM")
        .replace(/P\.M\./g, "PM")
        .replace(/\s+/g, " ")
        .trim();

    let match = input.match(
        /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/
    );

    if (match) {
        let hours = Number(match[1]);
        const minutes = Number(match[2] || 0);
        const period = match[3];

        if (hours < 1 || hours > 12 || minutes > 59) {
            return null;
        }

        if (period === "AM" && hours === 12) {
            hours = 0;
        }

        if (period === "PM" && hours !== 12) {
            hours += 12;
        }

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    match = input.match(/^(\d{1,2}):(\d{2})$/);

    if (match) {
        const hours = Number(match[1]);
        const minutes = Number(match[2]);

        if (hours > 23 || minutes > 59) {
            return null;
        }

        return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    }

    match = input.match(/^(\d{1,2})$/);

    if (match) {
        const hours = Number(match[1]);

        if (hours >= 0 && hours <= 23) {
            return `${String(hours).padStart(2, "0")}:00`;
        }
    }

    return null;
}

function extractTimeFromQuestion(question) {
    let text = convertIndianDigits(clean(question));

    let match = text.match(
        /\b(?:after|before|at|by)\s+(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?|\d{1,2}:\d{2})\b/i
    );

    if (match) {
        return {
            original: clean(match[1]),
            normalized: parseTime(match[1])
        };
    }

    // Hindi time extraction
    match = text.match(
        /(?:सुबह|दोपहर|शाम|रात)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:बजे)?/u
    );

    if (match && /बजे|के बाद|के पहले|से पहले|बाद/u.test(text)) {
        let hours = Number(match[1]);
        const minutes = Number(match[2] || 0);

        if (/शाम|रात|दोपहर/u.test(text) && hours < 12) {
            hours += 12;
        }

        return {
            original: `${match[1]}${match[2] ? ":" + match[2] : ""} बजे`,
            normalized: parseTime(
                `${hours}:${String(minutes).padStart(2, "0")}`
            )
        };
    }

    // Tamil time extraction
    match = text.match(
        /(?:காலை|மதியம்|மாலை|இரவு)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:மணி|மணிக்கு)?/u
    );

    if (match && /மணி|பிறகு|முன்பு|முன்னர்/u.test(text)) {
        let hours = Number(match[1]);
        const minutes = Number(match[2] || 0);

        if (/மாலை|இரவு|மதியம்/u.test(text) && hours < 12) {
            hours += 12;
        }

        return {
            original: `${match[1]}${match[2] ? ":" + match[2] : ""} மணி`,
            normalized: parseTime(
                `${hours}:${String(minutes).padStart(2, "0")}`
            )
        };
    }

    match = text.match(/\b(\d{1,2}:\d{2})\b/);

    if (match) {
        return {
            original: match[1],
            normalized: parseTime(match[1])
        };
    }

    return null;
}

function hasTimeKeyword(question) {
    return (
        /\b(after|before|at|by)\b/i.test(question) ||
        /के बाद|के पहले|से पहले|बाद|बजे/u.test(question) ||
        /பிறகு|முன்பு|முன்னர்|மணிக்கு|மணி/u.test(question)
    );
}

function getTimeCondition(question) {
    const text = clean(question);

    if (/\b(before|by)\b/i.test(text)) {
        return /\bby\b/i.test(text) ? "by" : "before";
    }

    if (/से पहले|के पहले|முன்பு|முன்னர்/u.test(text)) {
        return "before";
    }

    if (/\b(at)\b/i.test(text)) {
        return "at";
    }

    if (/\b(after)\b/i.test(text) || /के बाद|பிறகு/u.test(text)) {
        return "after";
    }

    return "after";
}

function matchesTimeCondition(busTime, requestedTime, condition) {
    if (!busTime || !requestedTime) return false;

    if (condition === "after") return busTime > requestedTime;
    if (condition === "before") return busTime < requestedTime;
    if (condition === "at") return busTime === requestedTime;
    if (condition === "by") return busTime <= requestedTime;

    return false;
}

// --------------------------------------------------
// QUESTION AND STOP EXTRACTION
// --------------------------------------------------

function extractFromAndTo(question) {
    const text = clean(question);

    const match = text.match(
        /\bfrom\s+(.+?)\s+to\s+(.+?)(?=\s+(?:after|before|at|by)\b|[?.!,]|$)/i
    );

    if (!match) return null;

    return {
        from: clean(match[1]),
        to: clean(match[2])
    };
}

function extractStopMentions(question) {
    const text = clean(question);
    const matches = [];

    getAllStops().forEach(stopObject => {
        const canonical = getCanonicalStop(stopObject);

        getAliases(stopObject).forEach(alias => {
            const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            const regex = new RegExp(
                `(^|[^\\p{L}\\p{N}])(${escaped})(?=$|[^\\p{L}\\p{N}])`,
                "giu"
            );

            let match;

            while ((match = regex.exec(text)) !== null) {
                matches.push({
                    stop: canonical,
                    index: match.index + match[1].length,
                    end: match.index + match[1].length + match[2].length
                });
            }
        });
    });

    matches.sort((a, b) => a.index - b.index);

    const unique = [];

    matches.forEach(item => {
        const overlaps = unique.some(existing =>
            item.index < existing.end &&
            item.end > existing.index
        );

        if (!overlaps) {
            unique.push(item);
        }
    });

    return unique;
}

function extractFromAndToMultilingual(question) {
    const englishRoute = extractFromAndTo(question);

    if (englishRoute) {
        return englishRoute;
    }

    const mentions = extractStopMentions(question);

    if (mentions.length >= 2) {
        return {
            from: mentions[0].stop,
            to: mentions[1].stop
        };
    }

    return null;
}

function extractDestination(question) {
    const match = clean(question).match(
        /\bto\s+(.+?)(?=\s+(?:after|before|at|by)\b|[?.!,]|$)/i
    );

    if (match) return clean(match[1]);

    const mentions = extractStopMentions(question);

    return mentions.length >= 2 ? mentions[1].stop : "";
}

function extractOrigin(question) {
    const match = clean(question).match(
        /\bfrom\s+(.+?)(?=\s+to\b|\s+(?:after|before|at|by)\b|[?.!,]|$)/i
    );

    if (match) return clean(match[1]);

    const mentions = extractStopMentions(question);

    return mentions.length >= 2 ? mentions[0].stop : "";
}

// --------------------------------------------------
// TIMETABLE HELPERS
// --------------------------------------------------

function getStopTime(schedule, stopName) {
    if (!schedule || !Array.isArray(schedule.stop_times)) {
        return null;
    }

    const entry = schedule.stop_times.find(item =>
        sameStop(item.stop, stopName)
    );

    if (!entry) return null;

    return parseTime(entry.time);
}

function getJourneyDetails(bus, from, to, language = "en") {
    const stops = getIntermediateStops(bus, from, to, language);

    const scheduleDetails = (bus.timetable || [])
        .map(schedule => ({
            departure_time: getStopTime(schedule, from),
            arrival_time: getStopTime(schedule, to)
        }))
        .filter(item =>
            item.departure_time && item.arrival_time
        );

    return {
        bus_number: bus.bus_number,
        route: getLocalized(bus.route, language),
        starting_point: getLocalized(bus.starting_point, language),
        destination: getLocalized(bus.destination, language),
        from: getLocalizedStop(from, language),
        to: getLocalizedStop(to, language),
        stops,
        arrival_minutes: bus.arrival_minutes ?? null,
        status: bus.status || "available",
        timetable: scheduleDetails
    };
}

function findBusesByDepartureTime(from, to, requestedTime, condition) {
    const results = [];
    const matchingBuses = findMatchingBuses(from, to);

    matchingBuses.forEach(bus => {
        (bus.timetable || []).forEach(schedule => {
            const departureTime = getStopTime(schedule, from);
            const arrivalTime = getStopTime(schedule, to);

            if (!departureTime || !arrivalTime) return;

            if (
                matchesTimeCondition(
                    departureTime,
                    requestedTime,
                    condition
                )
            ) {
                results.push({
                    bus_number: bus.bus_number,
                    route: bus.route,
                    starting_point: bus.starting_point,
                    destination: bus.destination,
                    from,
                    to,
                    stops: getIntermediateStops(bus, from, to),
                    departure_time: departureTime,
                    arrival_time: arrivalTime,
                    status: bus.status || "available"
                });
            }
        });
    });

    results.sort((a, b) =>
        a.departure_time.localeCompare(b.departure_time)
    );

    return results;
}

// --------------------------------------------------
// LOCALIZED PROMPTS
// --------------------------------------------------

app.get("/api/assistant/prompts", (req, res) => {
    const language = getLanguage(req.query.language);

    const prompts = {
        en: [
            "Which buses are available from Gandhipuram to Ukkadam?",
            "What are the stops between Gandhipuram and Ukkadam?",
            "Are there buses after 5 PM from Gandhipuram to Ukkadam?",
            "When will the next bus arrive?",
            "Show me the available bus routes."
        ],
        ta: [
            "காந்திபுரத்திலிருந்து உக்கடத்திற்கு எந்த பேருந்துகள் உள்ளன?",
            "காந்திபுரத்திலிருந்து உக்கடம் வரை உள்ள நிறுத்தங்கள் என்ன?",
            "காந்திபுரத்திலிருந்து உக்கடத்திற்கு மாலை 5 மணிக்குப் பிறகு பேருந்துகள் உள்ளனவா?",
            "அடுத்த பேருந்து எப்போது வரும்?",
            "கிடைக்கும் பேருந்து வழித்தடங்களைக் காட்டுங்கள்."
        ],
        hi: [
            "Gandhipuram से Ukkadam तक कौन सी बसें उपलब्ध हैं?",
            "Gandhipuram और Ukkadam के बीच कौन-कौन से बस स्टॉप हैं?",
            "क्या Gandhipuram से Ukkadam के लिए शाम 5 बजे के बाद बसें उपलब्ध हैं?",
            "अगली बस कब आएगी?",
            "उपलब्ध बस रूट दिखाइए।"
        ]
    };

    res.json({
        language,
        questions: prompts[language]
    });
});

// --------------------------------------------------
// BASIC ENDPOINTS
// --------------------------------------------------

app.get("/api", (req, res) => {
    res.json({
        message: "Welcome to Transora API",
        status: "Running"
    });
});

app.get("/test", (req, res) => {
    res.json({
        message: "Transora backend is working successfully"
    });
});

// --------------------------------------------------
// GET ALL ROUTES
// --------------------------------------------------

app.get("/api/routes", (req, res) => {
    const language = getLanguage(req.query.language);

    const routes = buses.map(bus => ({
        bus_number: bus.bus_number,
        route: getLocalized(bus.route, language),
        stops: (bus.stops || []).map(stop =>
            getLocalized(stop, language)
        )
    }));

    res.json(routes);
});

// --------------------------------------------------
// GET ALL BUSES
// --------------------------------------------------

app.get("/api/buses", (req, res) => {
    res.json({
        total_buses: buses.length,
        buses: buses.map(removeSeatInformation)
    });
});

// --------------------------------------------------
// GET A PARTICULAR BUS
// --------------------------------------------------

app.get("/api/buses/:busNumber", (req, res) => {
    const bus = buses.find(item =>
        sameText(item.bus_number, req.params.busNumber)
    );

    if (!bus) {
        return res.status(404).json(
            errorResponse(
                "invalid_bus",
                "Bus number not found. Please enter a valid bus number.",
                "பேருந்து எண் கிடைக்கவில்லை. சரியான பேருந்து எண்ணை உள்ளிடவும்.",
                req.query.language,
                "बस नंबर नहीं मिला। कृपया सही बस नंबर दर्ज करें।"
            )
        );
    }

    res.json(removeSeatInformation(bus));
});

// --------------------------------------------------
// GET BUS ARRIVAL INFORMATION
// --------------------------------------------------

app.get("/api/buses/:busNumber/arrival", (req, res) => {
    const bus = buses.find(item =>
        sameText(item.bus_number, req.params.busNumber)
    );

    if (!bus) {
        return res.status(404).json(
            errorResponse(
                "invalid_bus",
                "Bus number not found.",
                "பேருந்து எண் கிடைக்கவில்லை.",
                req.query.language,
                "बस नंबर नहीं मिला।"
            )
        );
    }

    res.json({
        bus_number: bus.bus_number,
        arrival_minutes: bus.arrival_minutes ?? null,
        status: bus.status || "available"
    });
});

// --------------------------------------------------
// SEARCH BUSES BETWEEN TWO STOPS
// --------------------------------------------------

app.get("/api/search", (req, res) => {
    const fromInput = clean(req.query.from);
    const toInput = clean(req.query.to);
    const language = getLanguage(req.query.language);

    if (!fromInput || !toInput) {
        return res.status(400).json(
            errorResponse(
                "missing_stops",
                "Please enter both starting point and destination.",
                "தொடக்க இடம் மற்றும் சேருமிடத்தை உள்ளிடவும்.",
                language,
                "कृपया शुरुआती बस स्टॉप और गंतव्य दोनों दर्ज करें।"
            )
        );
    }

    const from = getValidStop(fromInput);
    const to = getValidStop(toInput);

    if (!from || !to) {
        return res.status(400).json(
            errorResponse(
                "invalid_stop",
                "Invalid bus stop. Please enter a valid stop.",
                "தவறான பேருந்து நிறுத்தம். சரியான நிறுத்தத்தை உள்ளிடவும்.",
                language,
                "बस स्टॉप सही नहीं है। कृपया सही बस स्टॉप दर्ज करें।"
            )
        );
    }

    if (sameText(from, to)) {
        return res.status(400).json(
            errorResponse(
                "same_stops",
                "Starting point and destination cannot be the same. Please select a different destination.",
                "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                language,
                "शुरुआती बस स्टॉप और गंतव्य एक जैसे नहीं हो सकते। कृपया दूसरा गंतव्य चुनें।"
            )
        );
    }

    const matchingBuses = findMatchingBuses(from, to);

    if (matchingBuses.length === 0) {
        return res.status(404).json(
            errorResponse(
                "no_route",
                `No buses are available from ${from} to ${to}. Please try another route.`,
                `${getLocalizedStop(from, "ta")} இலிருந்து ${getLocalizedStop(to, "ta")} வரை பேருந்துகள் இல்லை. வேறு வழியைத் தேர்ந்தெடுக்கவும்.`,
                language,
                `${getLocalizedStop(from, "hi")} से ${getLocalizedStop(to, "hi")} तक कोई बस उपलब्ध नहीं है। कृपया दूसरा मार्ग चुनें।`
            )
        );
    }

    res.json({
        from: getLocalizedStop(from, language),
        to: getLocalizedStop(to, language),
        total_buses: matchingBuses.length,
        buses: matchingBuses.map(bus =>
            getJourneyDetails(bus, from, to, language)
        )
    });
});

// --------------------------------------------------
// SEARCH BUSES BY DESTINATION
// --------------------------------------------------

app.get("/api/search-destination", (req, res) => {
    const language = getLanguage(req.query.language);

    const destinationInput = clean(
        req.query.destination || req.query.to
    );

    const destination = getValidStop(destinationInput);

    if (!destination) {
        return res.status(400).json(
            errorResponse(
                "invalid_stop",
                "Invalid destination. Please enter a valid bus stop.",
                "தவறான சேருமிடம். சரியான பேருந்து நிறுத்தத்தை உள்ளிடவும்.",
                language,
                "गंतव्य सही नहीं है। कृपया सही बस स्टॉप दर्ज करें।"
            )
        );
    }

    const matchingBuses = getRunningBuses().filter(bus =>
        (bus.stops || []).some(stop =>
            sameStop(stop, destination)
        )
    );

    if (matchingBuses.length === 0) {
        return res.status(404).json(
            errorResponse(
                "no_buses",
                `No buses are available to ${destination}.`,
                `${getLocalizedStop(destination, "ta")} செல்ல பேருந்துகள் இல்லை.`,
                language,
                `${getLocalizedStop(destination, "hi")} के लिए कोई बस उपलब्ध नहीं है।`
            )
        );
    }

    res.json({
        destination: getLocalizedStop(destination, language),
        total_buses: matchingBuses.length,
        buses: matchingBuses.map(removeSeatInformation)
    });
});

// --------------------------------------------------
// MAIN VOICE AND TEXT ASSISTANT
// --------------------------------------------------

app.post("/api/assistant", (req, res) => {
    try {
        const question = clean(
            req.body.question ||
            req.body.message ||
            req.body.query
        );

        const language = getLanguage(req.body.language);

        let fromInput = clean(req.body.from);
        let toInput = clean(req.body.to);

        if (!question) {
            return res.status(400).json(
                errorResponse(
                    "missing_question",
                    "Please enter or speak your question.",
                    "தயவுசெய்து உங்கள் கேள்வியை உள்ளிடவும் அல்லது பேசவும்.",
                    language,
                    "कृपया अपना प्रश्न लिखें या बोलें।"
                )
            );
        }

        const extractedRoute = extractFromAndToMultilingual(question);

        if (extractedRoute) {
            fromInput = fromInput || extractedRoute.from;
            toInput = toInput || extractedRoute.to;
        }

        fromInput = fromInput || extractOrigin(question);
        toInput = toInput || extractDestination(question);

        // --------------------------------------------------
        // TIME-BASED BUS SEARCH
        // --------------------------------------------------

        if (hasTimeKeyword(question)) {
            const timeInfo = extractTimeFromQuestion(question);

            if (!timeInfo || !timeInfo.normalized) {
                return res.status(400).json(
                    errorResponse(
                        "invalid_time",
                        "Invalid time format. Please say a time like 5 PM, 5:30 PM, or 17:00.",
                        "தவறான நேர வடிவம். 5 PM, 5:30 PM அல்லது 17:00 போன்ற நேரத்தை உள்ளிடவும்.",
                        language,
                        "समय का प्रारूप सही नहीं है। कृपया 5 बजे, 5:30 बजे या 17:00 जैसे समय बताएं।"
                    )
                );
            }

            if (!fromInput) {
                return res.status(400).json(
                    errorResponse(
                        "missing_origin",
                        "Please mention your starting bus stop so I can check bus departure times.",
                        "பேருந்து புறப்படும் நேரத்தைச் சரிபார்க்க உங்கள் தொடக்க பேருந்து நிறுத்தத்தைக் குறிப்பிடவும்.",
                        language,
                        "बस के प्रस्थान का समय जानने के लिए कृपया अपना शुरुआती बस स्टॉप बताएं।"
                    )
                );
            }

            if (!toInput) {
                return res.status(400).json(
                    errorResponse(
                        "missing_destination",
                        "Please mention your destination.",
                        "உங்கள் சேருமிடத்தைக் குறிப்பிடவும்.",
                        language,
                        "कृपया अपना गंतव्य बताएं।"
                    )
                );
            }

            const from = getValidStop(fromInput);
            const to = getValidStop(toInput);

            if (!from || !to) {
                return res.status(400).json(
                    errorResponse(
                        "invalid_stop",
                        "Invalid bus stop. Please enter valid starting and destination stops.",
                        "தவறான பேருந்து நிறுத்தம். சரியான தொடக்க இடத்தையும் சேருமிடத்தையும் உள்ளிடவும்.",
                        language,
                        "बस स्टॉप सही नहीं है। कृपया सही शुरुआती स्टॉप और गंतव्य दर्ज करें।"
                    )
                );
            }

            if (sameText(from, to)) {
                return res.status(400).json(
                    errorResponse(
                        "same_stops",
                        "Starting point and destination cannot be the same. Please select a different destination.",
                        "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                        language,
                        "शुरुआती बस स्टॉप और गंतव्य एक जैसे नहीं हो सकते। कृपया दूसरा गंतव्य चुनें।"
                    )
                );
            }

            const condition = getTimeCondition(question);

            const availableBuses = findBusesByDepartureTime(
                from,
                to,
                timeInfo.normalized,
                condition
            );

            if (availableBuses.length === 0) {
                return res.status(404).json(
                    errorResponse(
                        "no_buses",
                        `No buses are scheduled to depart from ${from} ${condition} ${timeInfo.original} towards ${to}.`,
                        `${getLocalizedStop(from, "ta")} இலிருந்து ${getLocalizedStop(to, "ta")} செல்ல ${timeInfo.original} நேர நிபந்தனைக்கு ஏற்ப பேருந்துகள் அட்டவணையில் இல்லை.`,
                        language,
                        `${getLocalizedStop(from, "hi")} से ${getLocalizedStop(to, "hi")} के लिए ${timeInfo.original} की समय शर्त के अनुसार कोई बस निर्धारित नहीं है।`
                    )
                );
            }

            const busDescriptions = availableBuses.map(bus =>
                `Bus ${bus.bus_number} departs from ${getLocalizedStop(from, "en")} at ${bus.departure_time} and reaches ${getLocalizedStop(to, "en")} at ${bus.arrival_time}.`
            );

            const tamilDescriptions = availableBuses.map(bus =>
                `${bus.bus_number} பேருந்து ${getLocalizedStop(from, "ta")} இலிருந்து ${bus.departure_time} மணிக்குப் புறப்பட்டு ${getLocalizedStop(to, "ta")} இடத்தை ${bus.arrival_time} மணிக்கு அடையும்.`
            );

            const hindiDescriptions = availableBuses.map(bus =>
                `बस ${bus.bus_number}, ${getLocalizedStop(from, "hi")} से ${bus.departure_time} बजे रवाना होगी और ${getLocalizedStop(to, "hi")} ${bus.arrival_time} बजे पहुंचेगी।`
            );

            return res.json(
                createResponse(
                    "available_buses_after_time",
                    `Found ${availableBuses.length} bus schedule(s). ${busDescriptions.join(" ")}`,
                    `${availableBuses.length} பேருந்து அட்டவணைகள் கிடைத்துள்ளன. ${tamilDescriptions.join(" ")}`,
                    language,
                    {
                        from: getLocalizedStop(from, language),
                        to: getLocalizedStop(to, language),
                        requested_time: timeInfo.normalized,
                        total_buses: availableBuses.length,
                        buses: availableBuses
                    },
                    `${availableBuses.length} बसों का समय मिला। ${hindiDescriptions.join(" ")}`
                )
            );
        }

        // --------------------------------------------------
        // ROUTE QUESTIONS
        // --------------------------------------------------

        if (fromInput || toInput) {
            if (!fromInput || !toInput) {
                return res.status(400).json(
                    errorResponse(
                        "missing_stops",
                        "Please provide both starting point and destination.",
                        "தொடக்க இடம் மற்றும் சேருமிடத்தைக் குறிப்பிடவும்.",
                        language,
                        "कृपया शुरुआती बस स्टॉप और गंतव्य दोनों बताएं।"
                    )
                );
            }

            const from = getValidStop(fromInput);
            const to = getValidStop(toInput);

            if (!from || !to) {
                return res.status(400).json(
                    errorResponse(
                        "invalid_stop",
                        "Invalid bus stop. Please enter a valid starting point and destination.",
                        "தவறான பேருந்து நிறுத்தம். சரியான தொடக்க இடத்தையும் சேருமிடத்தையும் உள்ளிடவும்.",
                        language,
                        "बस स्टॉप सही नहीं है। कृपया सही शुरुआती स्टॉप और गंतव्य दर्ज करें।"
                    )
                );
            }

            if (sameText(from, to)) {
                return res.status(400).json(
                    errorResponse(
                        "same_stops",
                        "Starting point and destination cannot be the same. Please select a different destination.",
                        "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                        language,
                        "शुरुआती बस स्टॉप और गंतव्य एक जैसे नहीं हो सकते। कृपया दूसरा गंतव्य चुनें।"
                    )
                );
            }

            const matchingBuses = findMatchingBuses(from, to);

            if (matchingBuses.length === 0) {
                return res.status(404).json(
                    errorResponse(
                        "no_route",
                        `No buses are available from ${from} to ${to}. Please try another route.`,
                        `${getLocalizedStop(from, "ta")} இலிருந்து ${getLocalizedStop(to, "ta")} வரை பேருந்துகள் இல்லை. வேறு வழியைத் தேர்ந்தெடுக்கவும்.`,
                        language,
                        `${getLocalizedStop(from, "hi")} से ${getLocalizedStop(to, "hi")} तक कोई बस उपलब्ध नहीं है। कृपया दूसरा मार्ग चुनें।`
                    )
                );
            }

            const journeys = matchingBuses.map(bus =>
                getJourneyDetails(bus, from, to, language)
            );

            const english = matchingBuses.map(bus =>
                `Bus ${bus.bus_number} is available from ${getLocalizedStop(from, "en")} to ${getLocalizedStop(to, "en")}. Stops: ${getIntermediateStops(bus, from, to, "en").join(", ")}.`
            ).join(" ");

            const tamil = matchingBuses.map(bus =>
                `${bus.bus_number} பேருந்து ${getLocalizedStop(from, "ta")} இலிருந்து ${getLocalizedStop(to, "ta")} வரை உள்ளது. நிறுத்தங்கள்: ${getIntermediateStops(bus, from, to, "ta").join(", ")}.`
            ).join(" ");

            const hindi = matchingBuses.map(bus =>
                `बस ${bus.bus_number}, ${getLocalizedStop(from, "hi")} से ${getLocalizedStop(to, "hi")} तक उपलब्ध है। बस के स्टॉप हैं: ${getIntermediateStops(bus, from, to, "hi").join(", ")}।`
            ).join(" ");

            return res.json(
                createResponse(
                    "route",
                    english,
                    tamil,
                    language,
                    {
                        from: getLocalizedStop(from, language),
                        to: getLocalizedStop(to, language),
                        total_buses: journeys.length,
                        buses: journeys
                    },
                    hindi
                )
            );
        }

        // --------------------------------------------------
        // BUS NUMBER QUESTIONS
        // --------------------------------------------------

        const busNumberMatch = question.match(
            /\b(?:bus\s*)?([0-9]{1,3}[A-Z]?)\b/i
        );

        if (busNumberMatch) {
            const busNumber = busNumberMatch[1].toUpperCase();

            const bus = buses.find(item =>
                sameText(item.bus_number, busNumber)
            );

            if (!bus) {
                return res.status(404).json(
                    errorResponse(
                        "invalid_bus",
                        "Bus number not found. Please enter a valid bus number.",
                        "பேருந்து எண் கிடைக்கவில்லை. சரியான பேருந்து எண்ணை உள்ளிடவும்.",
                        language,
                        "बस नंबर नहीं मिला। कृपया सही बस नंबर दर्ज करें।"
                    )
                );
            }

            return res.json(
                createResponse(
                    "bus_details",
                    `Bus ${bus.bus_number} runs from ${getLocalized(bus.starting_point, "en")} to ${getLocalized(bus.destination, "en")}.`,
                    `${bus.bus_number} பேருந்து ${getLocalized(bus.starting_point, "ta")} இலிருந்து ${getLocalized(bus.destination, "ta")} வரை செல்கிறது.`,
                    language,
                    {
                        bus: removeSeatInformation(bus)
                    },
                    `बस ${bus.bus_number}, ${getLocalized(bus.starting_point, "hi")} से ${getLocalized(bus.destination, "hi")} तक चलती है।`
                )
            );
        }

        // --------------------------------------------------
        // GENERAL AVAILABLE-BUSES QUESTIONS
        // --------------------------------------------------

        const asksForBuses =
            /available buses|any buses|buses available|bus availability|show buses|show available buses/i.test(question) ||
            /बसें उपलब्ध|कोई बस|बस उपलब्ध|बस दिखाइए|बसें दिखाइए|कौन सी बस/u.test(question) ||
            /பேருந்துகள் உள்ளனவா|பேருந்துகள் கிடைக்குமா|பேருந்துகள்|பேருந்து உள்ளதா|பேருந்துகளைக் காட்டு/u.test(question);

        if (asksForBuses) {
            const availableBuses = getRunningBuses();

            if (availableBuses.length === 0) {
                return res.status(404).json(
                    errorResponse(
                        "no_buses",
                        "Sorry, no buses are currently available.",
                        "மன்னிக்கவும், தற்போது பேருந்துகள் எதுவும் கிடைக்கவில்லை.",
                        language,
                        "क्षमा करें, इस समय कोई बस उपलब्ध नहीं है।"
                    )
                );
            }

            return res.json(
                createResponse(
                    "available_buses",
                    `${availableBuses.length} buses are currently listed as available.`,
                    `தற்போது ${availableBuses.length} பேருந்துகள் கிடைக்கின்றன.`,
                    language,
                    {
                        total_buses: availableBuses.length,
                        buses: availableBuses.map(removeSeatInformation)
                    },
                    `इस समय ${availableBuses.length} बसें उपलब्ध हैं।`
                )
            );
        }

        // --------------------------------------------------
        // UNKNOWN QUESTIONS
        // --------------------------------------------------

        return res.status(400).json(
            errorResponse(
                "unknown_question",
                "Sorry, I could not understand your question. Please ask about a bus, route, or destination.",
                "மன்னிக்கவும், உங்கள் கேள்வியைப் புரிந்துகொள்ள முடியவில்லை. பேருந்து, வழித்தடம் அல்லது சேருமிடம் பற்றி கேட்கவும்.",
                language,
                "क्षमा करें, मैं आपका प्रश्न समझ नहीं पाया। कृपया बस, बस रूट या गंतव्य के बारे में पूछें।"
            )
        );

    } catch (error) {
        console.error("Assistant error:", error);

        return res.status(500).json(
            errorResponse(
                "server_error",
                "Something went wrong. Please try again.",
                "ஏதோ தவறு ஏற்பட்டுள்ளது. மீண்டும் முயற்சிக்கவும்.",
                req.body.language,
                "कुछ गलत हो गया है। कृपया दोबारा कोशिश करें।"
            )
        );
    }
});

// --------------------------------------------------
// HANDLE INVALID API ENDPOINTS
// --------------------------------------------------

app.use("/api", (req, res) => {
    const language = getLanguage(
        req.query.language || req.body?.language
    );

    const english = "API endpoint not found.";
    const tamil = "API முகவரி கிடைக்கவில்லை.";
    const hindi = "API पता नहीं मिला।";

    res.status(404).json({
        intent: "endpoint_not_found",
        english,
        tamil,
        hindi,
        reply:
            language === "hi"
                ? hindi
                : language === "ta"
                    ? tamil
                    : english
    });
});

// --------------------------------------------------
// GENERAL ERROR HANDLER
// --------------------------------------------------

app.use((error, req, res, next) => {
    console.error("Server error:", error.message);

    const language = getLanguage(
        req.query.language || req.body?.language
    );

    const english = "Internal server error. Please try again later.";
    const tamil = "சர்வரில் பிழை ஏற்பட்டுள்ளது. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.";
    const hindi = "सर्वर में त्रुटि हुई है। कृपया थोड़ी देर बाद दोबारा कोशिश करें।";

    res.status(500).json({
        intent: "server_error",
        english,
        tamil,
        hindi,
        reply:
            language === "hi"
                ? hindi
                : language === "ta"
                    ? tamil
                    : english
    });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
    console.log(`Transora server running on port ${PORT}`);
});
