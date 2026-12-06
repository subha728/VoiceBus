
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Allow the Vite frontend to communicate with the backend.
app.use((req, res, next) => {
    const allowedOrigins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173"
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

// Load bus data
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
    return String(value || "").trim().replace(/\s+/g, " ");
}

function normalize(value) {
    return clean(value).toLowerCase();
}

function sameText(a, b) {
    return normalize(a) === normalize(b);
}

function removeSeatInformation(bus) {
    const cleanedBus = { ...bus };

    delete cleanedBus.vacant_seats;
    delete cleanedBus.total_seats;
    delete cleanedBus.seats;

    return cleanedBus;
}

function getAllStops() {
    const stops = new Set();

    buses.forEach(bus => {
        (bus.stops || []).forEach(stop => {
            if (clean(stop)) {
                stops.add(clean(stop));
            }
        });
    });

    return [...stops];
}

function getValidStop(stop) {
    if (!stop) return null;

    return getAllStops().find(item => sameText(item, stop)) || null;
}

function getRunningBuses() {
    return buses.filter(bus =>
        normalize(bus.status) === "running"
    );
}

function findMatchingBuses(from, to) {
    return getRunningBuses().filter(bus => {
        const stops = bus.stops || [];

        const fromIndex = stops.findIndex(stop =>
            sameText(stop, from)
        );

        const toIndex = stops.findIndex(stop =>
            sameText(stop, to)
        );

        return (
            fromIndex !== -1 &&
            toIndex !== -1 &&
            fromIndex < toIndex
        );
    });
}

function getIntermediateStops(bus, from, to) {
    const stops = bus.stops || [];

    const fromIndex = stops.findIndex(stop =>
        sameText(stop, from)
    );

    const toIndex = stops.findIndex(stop =>
        sameText(stop, to)
    );

    if (
        fromIndex === -1 ||
        toIndex === -1 ||
        fromIndex >= toIndex
    ) {
        return [];
    }

    return stops.slice(fromIndex, toIndex + 1);
}

// --------------------------------------------------
// LANGUAGE HELPERS
// --------------------------------------------------

function getLanguage(language) {
    const value = normalize(language);

    return value === "ta" ||
        value.startsWith("ta-") ||
        value.includes("tamil")
        ? "ta"
        : "en";
}

function createResponse(
    intent,
    english,
    tamil,
    language = "en",
    additionalData = {}
) {
    const selectedLanguage = getLanguage(language);

    return {
        intent,
        ...additionalData,
        english,
        tamil,
        reply: selectedLanguage === "ta" ? tamil : english
    };
}

function errorResponse(
    intent,
    english,
    tamil,
    language = "en"
) {
    return createResponse(intent, english, tamil, language);
}

// --------------------------------------------------
// TIME HELPERS
// --------------------------------------------------

function parseTime(value) {
    if (!value) return null;

    const input = clean(value).toUpperCase();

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

    return null;
}

function extractTimeFromQuestion(question) {
    const text = clean(question);

    const match = text.match(
        /\b(?:after|before|at|by)\s+(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?|\d{1,2}:\d{2})\b/i
    );

    if (!match) return null;

    return {
        original: clean(match[1]),
        normalized: parseTime(match[1])
    };
}

function hasTimeKeyword(question) {
    return /\b(after|before|at|by)\b/i.test(question);
}

function getTimeCondition(question) {
    const match = clean(question).match(
        /\b(after|before|at|by)\b/i
    );

    return match ? match[1].toLowerCase() : "after";
}

function matchesTimeCondition(busTime, requestedTime, condition) {
    if (!busTime || !requestedTime) return false;

    if (condition === "after") {
        return busTime > requestedTime;
    }

    if (condition === "before") {
        return busTime < requestedTime;
    }

    if (condition === "at") {
        return busTime === requestedTime;
    }

    if (condition === "by") {
        return busTime <= requestedTime;
    }

    return false;
}

// --------------------------------------------------
// QUESTION EXTRACTION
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

function extractDestination(question) {
    const match = clean(question).match(
        /\bto\s+(.+?)(?=\s+(?:after|before|at|by)\b|[?.!,]|$)/i
    );

    return match ? clean(match[1]) : "";
}

function extractOrigin(question) {
    const match = clean(question).match(
        /\bfrom\s+(.+?)(?=\s+to\b|\s+(?:after|before|at|by)\b|[?.!,]|$)/i
    );

    return match ? clean(match[1]) : "";
}

// --------------------------------------------------
// TIMETABLE HELPERS
// --------------------------------------------------

function getStopTime(schedule, stopName) {
    if (!schedule || !Array.isArray(schedule.stop_times)) {
        return null;
    }

    const entry = schedule.stop_times.find(item =>
        sameText(item.stop, stopName)
    );

    if (!entry) return null;

    return parseTime(entry.time);
}

function getJourneyDetails(bus, from, to) {
    const stops = getIntermediateStops(bus, from, to);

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
        route: bus.route,
        starting_point: bus.starting_point,
        destination: bus.destination,
        from,
        to,
        stops,
        arrival_minutes: bus.arrival_minutes ?? null,
        status: bus.status,
        timetable: scheduleDetails
    };
}

// IMPORTANT:
// Time filtering happens at the STARTING STOP.
// It does not filter by destination arrival time.

function findBusesByDepartureTime(
    from,
    to,
    requestedTime,
    condition
) {
    const results = [];

    const matchingBuses = findMatchingBuses(from, to);

    matchingBuses.forEach(bus => {
        (bus.timetable || []).forEach(schedule => {
            const departureTime = getStopTime(schedule, from);
            const arrivalTime = getStopTime(schedule, to);

            if (!departureTime || !arrivalTime) {
                return;
            }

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
                    status: bus.status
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
// SUGGESTED ASSISTANT QUESTIONS
// --------------------------------------------------

app.get("/api/assistant/prompts", (req, res) => {
    const language = getLanguage(req.query.language);

    const englishQuestions = [
        "Which buses are available from Gandhipuram to Ukkadam?",
        "What are the stops between Gandhipuram and Ukkadam?",
        "Are there buses after 5 PM from Gandhipuram to Ukkadam?",
        "When will the next bus arrive?",
        "Show me the available bus routes."
    ];

    const tamilQuestions = [
        "காந்திபுரத்திலிருந்து உக்கடத்திற்கு எந்த பேருந்துகள் உள்ளன?",
        "காந்திபுரத்திலிருந்து உக்கடம் வரை உள்ள நிறுத்தங்கள் என்ன?",
        "காந்திபுரத்திலிருந்து உக்கடத்திற்கு மாலை 5 மணிக்குப் பிறகு பேருந்துகள் உள்ளனவா?",
        "அடுத்த பேருந்து எப்போது வரும்?",
        "கிடைக்கும் பேருந்து வழித்தடங்களைக் காட்டுங்கள்."
    ];

    res.json({
        language,
        questions: language === "ta"
            ? tamilQuestions
            : englishQuestions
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
    const routes = buses.map(bus => ({
        bus_number: bus.bus_number,
        route: bus.route,
        stops: bus.stops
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
                req.query.language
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
                req.query.language
            )
        );
    }

    res.json({
        bus_number: bus.bus_number,
        arrival_minutes: bus.arrival_minutes,
        status: bus.status
    });
});

// --------------------------------------------------
// SEARCH BUSES BETWEEN TWO STOPS
// --------------------------------------------------

app.get("/api/search", (req, res) => {
    const fromInput = clean(req.query.from);
    const toInput = clean(req.query.to);

    if (!fromInput || !toInput) {
        return res.status(400).json(
            errorResponse(
                "missing_stops",
                "Please enter both starting point and destination.",
                "தொடக்க இடம் மற்றும் சேருமிடத்தை உள்ளிடவும்.",
                req.query.language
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
                req.query.language
            )
        );
    }

    if (sameText(from, to)) {
        return res.status(400).json(
            errorResponse(
                "same_stops",
                "Starting point and destination cannot be the same. Please select a different destination.",
                "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                req.query.language
            )
        );
    }

    const matchingBuses = findMatchingBuses(from, to);

    if (matchingBuses.length === 0) {
        return res.status(404).json(
            errorResponse(
                "no_route",
                `No buses are available from ${from} to ${to}. Please try another route.`,
                `${from} இலிருந்து ${to} வரை பேருந்துகள் இல்லை. வேறு வழியைத் தேர்ந்தெடுக்கவும்.`,
                req.query.language
            )
        );
    }

    res.json({
        from,
        to,
        total_buses: matchingBuses.length,
        buses: matchingBuses.map(bus =>
            getJourneyDetails(bus, from, to)
        )
    });
});

// --------------------------------------------------
// SEARCH BUSES BY DESTINATION
// --------------------------------------------------

app.get("/api/search-destination", (req, res) => {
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
                req.query.language
            )
        );
    }

    const matchingBuses = getRunningBuses().filter(bus =>
        (bus.stops || []).some(stop =>
            sameText(stop, destination)
        )
    );

    if (matchingBuses.length === 0) {
        return res.status(404).json(
            errorResponse(
                "no_buses",
                `No buses are available to ${destination}.`,
                `${destination} செல்ல பேருந்துகள் இல்லை.`,
                req.query.language
            )
        );
    }

    res.json({
        destination,
        total_buses: matchingBuses.length,
        buses: matchingBuses.map(removeSeatInformation)
    });
});

// --------------------------------------------------
// MAIN VOICE AND TEXT ASSISTANT
// --------------------------------------------------

app.post("/api/assistant", (req, res) => {
    try {
        // Accept question, message, or query from the frontend.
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
                    language
                )
            );
        }

        // Extract route information from natural-language questions.
        const extractedRoute = extractFromAndTo(question);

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
                        language
                    )
                );
            }

            if (!fromInput) {
                return res.status(400).json(
                    errorResponse(
                        "missing_origin",
                        "Please mention your starting bus stop so I can check bus departure times.",
                        "பேருந்து புறப்படும் நேரத்தைச் சரிபார்க்க உங்கள் தொடக்க பேருந்து நிறுத்தத்தைக் குறிப்பிடவும்.",
                        language
                    )
                );
            }

            if (!toInput) {
                return res.status(400).json(
                    errorResponse(
                        "missing_destination",
                        "Please mention your destination.",
                        "உங்கள் சேருமிடத்தைக் குறிப்பிடவும்.",
                        language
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
                        language
                    )
                );
            }

            if (sameText(from, to)) {
                return res.status(400).json(
                    errorResponse(
                        "same_stops",
                        "Starting point and destination cannot be the same. Please select a different destination.",
                        "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                        language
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
                        `${from} இலிருந்து ${to} செல்ல ${timeInfo.original} நேரத்திற்கான நிபந்தனைக்கு ஏற்ப பேருந்துகள் அட்டவணையில் இல்லை.`,
                        language
                    )
                );
            }

            const busDescriptions = availableBuses.map(bus =>
                `Bus ${bus.bus_number} departs from ${from} at ${bus.departure_time} and reaches ${to} at ${bus.arrival_time}.`
            );

            const tamilDescriptions = availableBuses.map(bus =>
                `${bus.bus_number} பேருந்து ${from} இலிருந்து ${bus.departure_time} மணிக்குப் புறப்பட்டு ${to} இடத்தை ${bus.arrival_time} மணிக்கு அடையும்.`
            );

            return res.json(
                createResponse(
                    "available_buses_after_time",
                    `Found ${availableBuses.length} bus schedule(s). ${busDescriptions.join(" ")}`,
                    `${availableBuses.length} பேருந்து அட்டவணைகள் கிடைத்துள்ளன. ${tamilDescriptions.join(" ")}`,
                    language,
                    {
                        from,
                        to,
                        requested_time: timeInfo.normalized,
                        total_buses: availableBuses.length,
                        buses: availableBuses
                    }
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
                        language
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
                        language
                    )
                );
            }

            if (sameText(from, to)) {
                return res.status(400).json(
                    errorResponse(
                        "same_stops",
                        "Starting point and destination cannot be the same. Please select a different destination.",
                        "தொடக்க இடமும் சேருமிடமும் ஒன்றாக இருக்கக்கூடாது. வேறு சேருமிடத்தைத் தேர்ந்தெடுக்கவும்.",
                        language
                    )
                );
            }

            const matchingBuses = findMatchingBuses(from, to);

            if (matchingBuses.length === 0) {
                return res.status(404).json(
                    errorResponse(
                        "no_route",
                        `No buses are available from ${from} to ${to}. Please try another route.`,
                        `${from} இலிருந்து ${to} வரை பேருந்துகள் இல்லை. வேறு வழியைத் தேர்ந்தெடுக்கவும்.`,
                        language
                    )
                );
            }

            const journeys = matchingBuses.map(bus =>
                getJourneyDetails(bus, from, to)
            );

            const english = journeys.map(journey =>
                `Bus ${journey.bus_number} is available from ${from} to ${to}. Stops: ${journey.stops.join(", ")}.`
            ).join(" ");

            const tamil = journeys.map(journey =>
                `${from} இலிருந்து ${to} வரை ${journey.bus_number} பேருந்து உள்ளது. நிறுத்தங்கள்: ${journey.stops.join(", ")}.`
            ).join(" ");

            return res.json(
                createResponse(
                    "route",
                    english,
                    tamil,
                    language,
                    {
                        from,
                        to,
                        total_buses: journeys.length,
                        buses: journeys
                    }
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
                        language
                    )
                );
            }

            return res.json(
                createResponse(
                    "bus_details",
                    `Bus ${bus.bus_number} runs from ${bus.starting_point} to ${bus.destination}.`,
                    `${bus.bus_number} பேருந்து ${bus.starting_point} இலிருந்து ${bus.destination} வரை செல்கிறது.`,
                    language,
                    {
                        bus: removeSeatInformation(bus)
                    }
                )
            );
        }

        // --------------------------------------------------
        // GENERAL AVAILABLE-BUSES QUESTIONS
        // --------------------------------------------------

        if (
            /available buses|any buses|buses available|bus availability|show buses/i.test(question)
        ) {
            const availableBuses = getRunningBuses();

            if (availableBuses.length === 0) {
                return res.status(404).json(
                    errorResponse(
                        "no_buses",
                        "Sorry, no buses are currently available.",
                        "மன்னிக்கவும், தற்போது பேருந்துகள் எதுவும் கிடைக்கவில்லை.",
                        language
                    )
                );
            }

            return res.json(
                createResponse(
                    "available_buses",
                    `${availableBuses.length} buses are currently listed as running.`,
                    `தற்போது ${availableBuses.length} பேருந்துகள் இயக்கத்தில் உள்ளன.`,
                    language,
                    {
                        total_buses: availableBuses.length,
                        buses: availableBuses.map(removeSeatInformation)
                    }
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
                language
            )
        );

    } catch (error) {
        console.error("Assistant error:", error);

        return res.status(500).json(
            errorResponse(
                "server_error",
                "Something went wrong. Please try again.",
                "ஏதோ தவறு ஏற்பட்டுள்ளது. மீண்டும் முயற்சிக்கவும்.",
                req.body.language
            )
        );
    }
});

// --------------------------------------------------
// HANDLE INVALID API ENDPOINTS
// --------------------------------------------------

app.use("/api", (req, res) => {
    res.status(404).json({
        intent: "endpoint_not_found",
        english: "API endpoint not found.",
        tamil: "API முகவரி கிடைக்கவில்லை.",
        reply: getLanguage(req.query.language) === "ta"
            ? "API முகவரி கிடைக்கவில்லை."
            : "API endpoint not found."
    });
});

// --------------------------------------------------
// GENERAL ERROR HANDLER
// --------------------------------------------------

app.use((error, req, res, next) => {
    console.error("Server error:", error.message);

    res.status(500).json({
        intent: "server_error",
        english: "Internal server error. Please try again later.",
        tamil: "சர்வரில் பிழை ஏற்பட்டுள்ளது. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
        reply: "Internal server error. Please try again later."
    });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
    console.log(`Transora server running on port ${PORT}`);
});

