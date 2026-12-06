export type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'kn' | 'ml' | 'bn' | 'mr';

export type ScreenId =
  | 'home'
  | 'routes'
  | 'assistant'
  | 'keypad'
  | 'languages'
  | 'settings'
  | 'help';

export type TextSizeOption = 'standard' | 'large' | 'xlarge';
export type VoiceSpeedOption = 'slow' | 'normal' | 'clear';
export type VoiceToneOption = 'warm-female' | 'calm-male';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  region: string;
  speechLang: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  sampleAnnouncement: string;
  greetingReply: string;
  nextBusReply: string;
  navigationReply: string;
}

export interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: string;
  routeHint?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const INDIAN_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    region: 'Pan-India Transit Standard',
    speechLang: 'en-IN',
    welcomeTitle: 'Welcome to TRANSORA',
    welcomeSubtitle: 'Your calm, multilingual voice companion for effortless city bus travel.',
    sampleAnnouncement:
      'Welcome to TRANSORA. Select a route or tap Search Buses to hear live arrival announcements.',
    greetingReply:
      'Hello! I am your TRANSORA Travel Assistant. Ask me about bus routes, next bus arrivals, or destinations.',
    nextBusReply:
      'Checking live bus arrival details from the transit server.',
    navigationReply:
      'Select any bus route to view stop-by-stop timetable and spoken boarding guidance.',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    region: 'North & Central India',
    speechLang: 'hi-IN',
    welcomeTitle: 'TRANSORA में आपका स्वागत है',
    welcomeSubtitle: 'सरल और सुरक्षित बस यात्रा के लिए आपका बहुभाषी वॉयस साथी।',
    sampleAnnouncement:
      'TRANSORA में आपका स्वागत है। लाइव बस समय सुनने के लिए रूट चुनें या बस खोजें।',
    greetingReply:
      'नमस्ते! मैं आपका TRANSORA यात्रा सहायक हूँ। आप मुझसे बस रूट, अगली बस का समय या गंतव्य के बारे में पूछ सकते हैं।',
    nextBusReply:
      'ट्रांज़िट सर्वर से लाइव बस आगमन विवरण प्राप्त किया जा रहा है।',
    navigationReply:
      'स्टॉप-दर-स्टॉप समय सारणी और वॉयस मार्गदर्शन देखने के लिए कोई भी बस रूट चुनें।',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    region: 'Tamil Nadu & Puducherry',
    speechLang: 'ta-IN',
    welcomeTitle: 'TRANSORA-விற்கு நல்வரவு',
    welcomeSubtitle: 'எளிமையான நகரப் பேருந்து பயணத்திற்கான உங்கள் பன்மொழி குரல் வழிகாட்டி.',
    sampleAnnouncement:
      'TRANSORA-விற்கு நல்வரவு. நேரலை பேருந்து நேரத்தைக் கேட்க வழித்தடத்தைத் தேர்ந்தெடுக்கவும்.',
    greetingReply:
      'வணக்கம்! நான் உங்கள் TRANSORA பயண உதவியாளர். பேருந்து வழித்தடம், அடுத்த பேருந்து நேரம் அல்லது சேருமிடத்தைப் பற்றிக் கேளுங்கள்.',
    nextBusReply:
      'நேரலை பேருந்து வருகை விவரங்கள் சரிபார்க்கப்படுகின்றன.',
    navigationReply:
      'நிறுத்தங்கள் மற்றும் கால அட்டவணையைப் பார்க்க எந்தவொரு பேருந்து வழித்தடத்தையும் தேர்ந்தெடுக்கவும்.',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    region: 'Telangana & Andhra Pradesh',
    speechLang: 'te-IN',
    welcomeTitle: 'TRANSORA కు స్వాగతం',
    welcomeSubtitle: 'సులభమైన నగర బస్సు ప్రయాణం కోసం మీ బహుభాషా వాయిస్ సహాయకుడు.',
    sampleAnnouncement:
      'TRANSORA కు స్వాగతం. లైవ్ బస్సు సమయాల కోసం రూట్‌ను ఎంచుకోండి.',
    greetingReply:
      'నమస్కారం! నేను మీ TRANSORA ప్రయాణ సహాయకుడిని. బస్సు రూట్లు, రాక సమయాలు లేదా గమ్యం గురించి అడగండి.',
    nextBusReply:
      'లైవ్ బస్సు రాక వివరాలు తనిఖీ చేయబడుతున్నాయి.',
    navigationReply:
      'స్టాప్‌లు మరియు టైమ్‌టేబుల్ చూడటానికి ఏదైనా బస్సు రూట్‌ను ఎంచుకోండి.',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    region: 'Karnataka',
    speechLang: 'kn-IN',
    welcomeTitle: 'TRANSORA ಗೆ ಸುಸ್ವಾಗತ',
    welcomeSubtitle: 'ಸರಳ ಮತ್ತು ಸುರಕ್ಷಿತ ನಗರ ಬಸ್ ಪ್ರಯಾಣಕ್ಕಾಗಿ ನಿಮ್ಮ ಬಹುಭಾಷಾ ಧ್ವನಿ ಸಂಗಾತಿ.',
    sampleAnnouncement:
      'TRANSORA ಗೆ ಸುಸ್ವಾಗತ. ಲೈವ್ ಬಸ್ ಸಮಯಗಳನ್ನು ಕೇಳಲು ಮಾರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    greetingReply:
      'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ TRANSORA ಪ್ರಯಾಣ ಸಹಾಯಕ. ಬಸ್ ಮಾರ್ಗ, ಮುಂದಿನ ಬಸ್ ಸಮಯ ಅಥವಾ ಗಮ್ಯಸ್ಥಾನದ ಬಗ್ಗೆ ಕೇಳಿ.',
    nextBusReply:
      'ಲೈವ್ ಬಸ್ ಆಗಮನದ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ.',
    navigationReply:
      'ನಿಲ್ದಾಣಗಳು ಮತ್ತು ವೇಳಾಪಟ್ಟಿಯನ್ನು ನೋಡಲು ಯಾವುದೇ ಬಸ್ ಮಾರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    region: 'Kerala',
    speechLang: 'ml-IN',
    welcomeTitle: 'TRANSORA-യിലേക്ക് സ്വാഗതം',
    welcomeSubtitle: 'ലളിതമായ ബസ് യാത്രയ്ക്കായി നിങ്ങളുടെ ബഹുഭാഷാ ശബ്ദ സഹായി.',
    sampleAnnouncement:
      'TRANSORA-യിലേക്ക് സ്വാഗതം. തത്സമയ ബസ് സമയം അറിയാൻ റൂട്ട് തിരഞ്ഞെടുക്കുക.',
    greetingReply:
      'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ TRANSORA യാത്രാ സഹായിയാണ്. ബസ് റൂട്ടുകളോ സമയമോ ചോദിക്കൂ.',
    nextBusReply:
      'തത്സമയ ബസ് വിവരങ്ങൾ പരിശോധിക്കുന്നു.',
    navigationReply:
      'സ്റ്റോപ്പുകളും ടൈംടേബിളും കാണാൻ ഒരു ബസ് റൂട്ട് തിരഞ്ഞെടുക്കുക.',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    region: 'West Bengal & Tripura',
    speechLang: 'bn-IN',
    welcomeTitle: 'TRANSORA-তে স্বাগতম',
    welcomeSubtitle: 'সহজ ও নিরাপদ বাস যাত্রার জন্য আপনার বহুভাষিক ভয়েস সঙ্গী।',
    sampleAnnouncement:
      'TRANSORA-তে স্বাগতম। লাইভ বাসের সময় জানতে একটি রুট নির্বাচন করুন।',
    greetingReply:
      'নমস্কার! আমি আপনার TRANSORA ভ্রমণ সহায়ক। বাসের রুট, পরবর্তী বাসের সময় বা গন্তব্য সম্পর্কে জিজ্ঞাসা করুন।',
    nextBusReply:
      'লাইভ বাসের আগমনের তথ্য যাচাই করা হচ্ছে।',
    navigationReply:
      'স্টপ এবং সময়সূচী দেখতে যেকোনো বাস রুট নির্বাচন করুন।',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    region: 'Maharashtra & Goa',
    speechLang: 'mr-IN',
    welcomeTitle: 'TRANSORA मध्ये आपले स्वागत आहे',
    welcomeSubtitle: 'सोप्या आणि सुरक्षित बस प्रवासासाठी तुमचा बहुभाषिक व्हॉईस सोबती.',
    sampleAnnouncement:
      'TRANSORA मध्ये आपले स्वागत आहे. थेट बसच्या वेळा ऐकण्यासाठी मार्ग निवडा.',
    greetingReply:
      'नमस्कार! मी तुमचा TRANSORA प्रवास सहाय्यक आहे. बस मार्ग, पुढील बसची वेळ किंवा गंतव्याबद्दल विचारा.',
    nextBusReply:
      'थेट बस आगमनाचा तपशील तपासला जात आहे.',
    navigationReply:
      'थांबे आणि वेळापत्रक पाहण्यासाठी कोणताही बस मार्ग निवडा.',
  },
];

export const QUICK_ASSISTANT_PROMPTS = [
  {
    id: 'prompt-routes',
    label: 'Show all available buses & routes',
  },
  {
    id: 'prompt-318',
    label: 'When is Bus 318 arriving?',
  },
  {
    id: 'prompt-timetable',
    label: 'Check next bus departure times',
  },
  {
    id: 'prompt-help',
    label: 'Which bus should I take?',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'What is Service Code 318 on the TRANSORA Keypad?',
    answer:
      'Code 318 is TRANSORA’s quick-access Transit Voice Helpline and express bus lookup code. Dialing a bus or service number like 318 and tapping CALL fetches live bus arrival information and reads it aloud.',
  },
  {
    id: 'faq-2',
    question: 'How does Elderly-Friendly Interface mode help?',
    answer:
      'Enabling Elderly-Friendly Mode in Settings increases text legibility across every screen, enlarges button touch areas, slows down spoken voice announcements for clearer listening, and keeps Repeat Voice Announcement one tap away.',
  },
  {
    id: 'faq-3',
    question: 'Which Indian languages does TRANSORA support?',
    answer:
      'TRANSORA supports 8 Indian languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, and Marathi. You can switch languages anytime from the Languages screen or Settings.',
  },
  {
    id: 'faq-4',
    question: 'How do I search for buses between two stops?',
    answer:
      'Open the Routes screen, use the searchable From and To stop dropdowns populated live from the transit server, and tap Search Buses to view matching routes, arrival minutes, live status, and full timetables.',
  },
];
