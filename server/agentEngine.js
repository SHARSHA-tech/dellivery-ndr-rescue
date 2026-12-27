function detectLanguage(message) {
  // Detect Tamil characters
  if (/[\u0B80-\u0BFF]/.test(message)) {
    return "ta";
  }

  // Detect Hindi characters
  if (/[\u0900-\u097F]/.test(message)) {
    return "hi";
  }

    const hinglishWords = [
    "nahi",
    "nahin",
    "haan",
    "han",
    "kal",
    "aaj",
    "paisa",
    "paise",
    "pata",
    "chahiye",
    "karna",
    "karo",
    "mera",
    "meri",
    "mujhe",
    "aapka",
    "subah",
    "shaam",
    "raat",
    "dopahar",
    "theek hai",
  ];

  const text = message.toLowerCase();

 if (
  hinglishWords.some((word) =>
    new RegExp(`\\b${word}\\b`).test(text)
  )
) {
    return "hinglish";
  }

  return "en";
}
function detectIntent(message, previousIntent = null) {
  const text = message.toLowerCase().trim();
  // Always prioritize STOP requests
  if (
    text === "stop" ||
    text.includes("stop messaging") ||
    text.includes("don't message") ||
    text.includes("band karo") ||
    text.includes("message mat bhejo") ||
    text.includes("संदेश मत भेजें") ||
    text.includes("मैसेज बंद करो") ||
    text.includes("செய்தி அனுப்பாதீர்கள்")
  ) {
    return "opt_out";
  }
    // Customer requests a human agent
  if (
    text.includes("human") ||
    text.includes("real person") ||
    text.includes("customer care") ||
    text.includes("customer support") ||
    text.includes("talk to agent") ||
    text.includes("speak to agent") ||
    text.includes("talk to someone") ||
    text.includes("speak to someone") ||
    text.includes("representative") ||
    text.includes("मुझे एजेंट से बात करनी है") ||
    text.includes("மனிதரிடம் பேச வேண்டும்")
  ) {
    return "handoff";
  }
   // Handle address confirmation
if (previousIntent === "awaiting_address_confirmation") {
  if (
    ["yes", "yeah", "yep", "confirm", "proceed", "okay", "ok",
      "haan", "han", "ha", "हाँ", "हां", "ஆம்", "சரி"].includes(text)
  ) {
    return "confirm_address";
  }

  if (
    ["no", "nope", "cancel", "nahi", "nahin", "नहीं", "नही",
      "இல்லை"].includes(text)
  ) {
    return "reject_address";
  }
}

// Handle replies during address correction
if (previousIntent === "address_update") {
  return "address_update";
}
  
// Handle RTO confirmation
if (previousIntent === "awaiting_rto_confirmation") {
  if (
    ["yes", "yeah", "yep", "confirm", "proceed", "okay", "ok",
      "haan", "han", "ha", "हाँ", "हां", "ஆம்", "சரி"].includes(text)
  ) {
    return "confirm_rto";
  }

  if (
    ["no", "nope", "cancel", "nahi", "nahin", "नहीं", "नही",
      "இல்லை"].includes(text)
  ) {
    return "reject_rto";
  }
}
// Handle prepaid payment confirmation
if (previousIntent === "awaiting_payment_confirmation") {
  if (
    ["yes", "yeah", "yep", "confirm", "proceed", "okay", "ok",
      "haan", "han", "ha", "हाँ", "हां", "ஆம்", "சரி"].includes(text)
  ) {
    return "confirm_prepaid";
  }

  if (
    ["no", "nope", "cancel", "nahi", "nahin", "नहीं", "नही",
      "இல்லை"].includes(text)
  ) {
    return "reject_prepaid";
  }
}
  // Understand customer's confirmation
if (previousIntent === "awaiting_confirmation") {
  if (
    ["yes", "yeah", "yep", "confirm", "proceed", "okay", "ok",
      "haan", "han", "ha", "हाँ", "हां", "ஆம்", "சரி"].includes(text)
  ) {
    return "confirm_reattempt";
  }

  if (
    ["no", "nope", "cancel", "not now", "nahi", "nahin",
      "नहीं", "नही", "இல்லை"].includes(text)
  ) {
    return "reject_reattempt";
  }
}

// Understand a reply to a delivery rescheduling question
if (previousIntent === "reattempt") {

  // Delivery time-slot detection
  if (
    text.includes("morning") ||
    text.includes("afternoon") ||
    text.includes("evening") ||
    text.includes("night") ||
    text.includes("subah") ||
    text.includes("dopahar") ||
    text.includes("shaam") ||
    text.includes("raat") ||
    text.includes("सुबह") ||
    text.includes("दोपहर") ||
    text.includes("शाम") ||
    text.includes("रात") ||
    text.includes("காலை") ||
    text.includes("மதியம்") ||
    text.includes("மாலை") ||
    text.includes("இரவு")
  ) {
    return "reattempt_slot";
  }

  // Delivery date detection
  if (
    text.includes("tomorrow") ||
    text.includes("today") ||
    text.includes("kal") ||
    text.includes("aaj") ||
    text.includes("कल") ||
    text.includes("आज") ||
    text.includes("நாளை") ||
    text.includes("இன்று") ||
    /\b\d{1,2}(st|nd|rd|th)?\s*(january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(text)
  ) {
    return "reattempt_date";
  }
}

  // Customer refuses delivery
  if (
    text.includes("not ordered") ||
    text.includes("did not order") ||
    text.includes("didn't order") ||
    text.includes("don't want") ||
    text.includes("do not want") ||
    text.includes("refuse") ||
    text.includes("cancel") ||
    text.includes("nahi chahiye") ||
    text.includes("nahi lena") ||
    text.includes("delivery nahi chahiye") ||
    text.includes("नहीं चाहिए") ||
    text.includes("नहीं लेना") ||
    text.includes("डिलीवरी नहीं चाहिए") ||
    text.includes("வேண்டாம்") ||
    text.includes("டெலிவரி வேண்டாம்")
  ) {
    return "rto";
  }
 // Address issue - English, Hinglish, Hindi and Tamil
if (
  text.includes("address") ||
  text.includes("landmark") ||
  text.includes("pata") ||
  text.includes("ghar") ||
  text.includes("makaan") ||
  text.includes("पता") ||
  text.includes("घर") ||
  text.includes("मकान") ||
  text.includes("முகவரி") ||
  text.includes("வீட்டு எண்") ||
  text.includes("தெரு") ||
  /\b\d{6}\b/.test(text)
) {
  return "address_update";
}
// Online payment - English, Hinglish, Hindi and Tamil
if (
  text.includes("prepaid") ||
  text.includes("online payment") ||
  text.includes("pay online") ||
  text.includes("online paisa") ||
  text.includes("online payment karna") ||
  text.includes("ऑनलाइन भुगतान") ||
  text.includes("ऑनलाइन पेमेंट") ||
  text.includes("पैसे ऑनलाइन") ||
  text.includes("ஆன்லைன் கட்டணம்") ||
  text.includes("ஆன்லைனில் பணம்")
) {
  return "prepaid";
}
  



   // Customer wants delivery rescheduled
  if (
    text.includes("tomorrow") ||
    text.includes("later") ||
    text.includes("reschedule") ||
    text.includes("delivery") ||
text.includes("deliver") ||
    text.includes("फिर से डिलीवर") ||
    text.includes("दोबारा डिलीवरी") ||
    text.includes("फिर से भेजें") ||
    text.includes("kal") ||
    text.includes("chahiye") ||
    text.includes("कल") ||
    text.includes("डिलीवरी चाहिए") ||
    text.includes("நாளை") ||
text.includes("டெலிவரி வேண்டும்") ||
text.includes("மீண்டும் டெலிவரி") ||
text.includes("மீண்டும் டெலிவரி செய்ய வேண்டும்")
  ) {
    return "reattempt";
  }

 // COD issue - English, Hinglish, Hindi and Tamil
if (
  text.includes("cash") ||
  text.includes("cod") ||
  text.includes("money") ||
  text.includes("cash on delivery") ||
  text.includes("cash ready nahi") ||
  text.includes("paisa nahi hai") ||
  text.includes("paise nahi hain") ||
  text.includes("नकद") ||
  text.includes("कैश") ||
  text.includes("पैसे नहीं हैं") ||
  text.includes("பணம் இல்லை") ||
  text.includes("பணம் தயாராக இல்லை")
) {
  return "cod_not_ready";
}

  return "unknown";
}

function translateReply(intent, language) {
  const translations = {
    hi: {
      opt_out: "हम आपको डिलीवरी के संदेश भेजना बंद कर देंगे। धन्यवाद।",
      rto: "हम आपकी बात समझते हैं। हम आपका अनुरोध डिलीवरी टीम को भेजेंगे।",
      reattempt: "ज़रूर! आपको किस तारीख और समय पर डिलीवरी चाहिए?",
      
      already_scheduled: "आपकी डिलीवरी पहले से निर्धारित है। दोबारा अनुरोध नहीं भेजा गया।",
      reattempt_date: "धन्यवाद! आपकी पसंदीदा डिलीवरी तारीख दर्ज कर ली गई है। कृपया डिलीवरी का समय भी बताएं।",
      reattempt_slot: "ठीक है! आपकी पसंद का समय दर्ज कर लिया गया है। क्या मैं इस डिलीवरी को शेड्यूल कर दूँ?",
      confirm_reattempt: "धन्यवाद! आपका डिलीवरी दोबारा शेड्यूल करने का अनुरोध भेज दिया गया है।",
      reject_reattempt: "कोई बात नहीं। कृपया कोई दूसरी तारीख या समय बताएं।",
      address_update: "ज़रूर! कृपया अपना घर नंबर, सड़क का नाम और क्षेत्र बताएं।",
      address_landmark: "कृपया अपने पते के पास कोई प्रसिद्ध जगह या लैंडमार्क बताएं।",
address_city: "कृपया अपना शहर बताएं।",
address_pincode: "कृपया अपना छह अंकों का पिनकोड बताएं।",
      confirm_address: "धन्यवाद! आपका नया पता कन्फर्म हो गया है।",
      reject_address: "कोई बात नहीं। आपका पता नहीं बदला गया है।",
      prepaid: "क्या आप कैश ऑन डिलीवरी से ऑनलाइन भुगतान में बदलना चाहते हैं? हाँ या नहीं में जवाब दें।",
      confirm_prepaid: "धन्यवाद! आपका भुगतान तरीका ऑनलाइन भुगतान में बदलने का अनुरोध भेज दिया गया है।",
      reject_prepaid: "कोई बात नहीं। आपका भुगतान तरीका कैश ऑन डिलीवरी ही रहेगा।",
      confirm_rto: "धन्यवाद! आपका रिटर्न अनुरोध भेज दिया गया है।",
      reject_rto: "ठीक है। आपका पार्सल रिटर्न के लिए नहीं भेजा जाएगा।",
      cod_not_ready: "कोई बात नहीं। क्या आप अपनी डिलीवरी दोबारा शेड्यूल करना चाहेंगे?",
      unknown: "माफ़ कीजिए, मुझे आपकी बात समझ नहीं आई। कृपया अपनी समस्या बताएं।",
    },

    hinglish: {
      opt_out: "Hum aapko delivery messages bhejna band kar denge. Thank you.",
      rto: "Hum samajh gaye. Aapka request delivery team ko bhej denge.",
      reattempt: "Sure! Aapko kis date aur time par delivery chahiye?",
      reattempt_date: "Thank you! Aapki preferred delivery date note kar li hai. Please delivery ka time bhi batayein.",
      reattempt_slot: "Theek hai! Aapka preferred time note kar liya hai. Kya main delivery schedule kar doon?",
      confirm_reattempt: "Thank you! Aapki delivery rescheduling request submit kar di gayi hai.",
      reject_reattempt: "Koi baat nahi. Please koi doosri date ya time batayein.",
      address_update: "Sure! Apna house number, street name aur area share kijiye.",
      address_landmark: "Please apne address ke paas koi famous landmark batayein.",
address_city: "Please apna city batayein.",
address_pincode: "Please apna 6-digit pincode batayein.",
      confirm_address: "Thank you! Aapka naya address confirm ho gaya hai.",
      reject_address: "Koi baat nahi. Aapka address change nahi kiya gaya hai.",
      prepaid: "Kya aap COD se online payment mein change karna chahenge? Yes ya No reply karein.",
      confirm_prepaid: "Thank you! Aapka online payment mein change karne ka request submit ho gaya hai.",
      reject_prepaid: "Koi baat nahi. Aapka payment method COD hi rahega.",
      confirm_rto: "Thank you! Aapka return request submit kar diya gaya hai.",
      reject_rto: "Theek hai. Aapka parcel return ke liye nahi bheja jayega.",
      cod_not_ready: "Koi baat nahi. Kya aap delivery reschedule karna chahenge?",
      unknown: "Sorry, mujhe aapki baat samajh nahi aayi. Please apni delivery problem batayein.",
    },

    ta: {
      opt_out: "இனிமேல் உங்களுக்கு டெலிவரி செய்திகள் அனுப்பமாட்டோம். நன்றி.",
      rto: "உங்கள் கோரிக்கையைப் புரிந்துகொண்டோம். அதை டெலிவரி குழுவிற்கு அனுப்புகிறோம்.",
      reattempt: "நிச்சயமாக! எந்த தேதியில், எந்த நேரத்தில் டெலிவரி வேண்டும்?",
      already_scheduled: "உங்கள் டெலிவரி ஏற்கனவே திட்டமிடப்பட்டுள்ளது. மீண்டும் கோரிக்கை அனுப்பப்படவில்லை.",
      reattempt_date: "நன்றி! நீங்கள் விரும்பிய டெலிவரி தேதி பதிவு செய்யப்பட்டது. டெலிவரி நேரத்தையும் தெரிவிக்கவும்.",
      reattempt_slot: "சரி! நீங்கள் விரும்பிய நேரம் பதிவு செய்யப்பட்டது. டெலிவரியை திட்டமிடலாமா?",
      confirm_reattempt: "நன்றி! உங்கள் டெலிவரி மறுதிட்டமிடல் கோரிக்கை அனுப்பப்பட்டது.",
      reject_reattempt: "பரவாயில்லை. வேறு தேதியையோ நேரத்தையோ தெரிவிக்கவும்.",
      address_update: "உங்கள் வீட்டு எண், தெரு பெயர் மற்றும் பகுதியைப் பகிரவும்.",
      address_landmark: "உங்கள் முகவரிக்கு அருகிலுள்ள முக்கியமான இடத்தைத் தெரிவிக்கவும்.",
address_city: "உங்கள் நகரத்தின் பெயரைத் தெரிவிக்கவும்.",
address_pincode: "உங்கள் ஆறு இலக்க அஞ்சல் குறியீட்டைத் தெரிவிக்கவும்.",
      confirm_address: "நன்றி! உங்கள் புதிய முகவரி உறுதிப்படுத்தப்பட்டது.",
      reject_address: "பரவாயில்லை. உங்கள் முகவரி மாற்றப்படவில்லை.",
      prepaid: "COD முறையிலிருந்து ஆன்லைன் கட்டணத்திற்கு மாற விரும்புகிறீர்களா? ஆம் அல்லது இல்லை என்று பதிலளிக்கவும்.",
      confirm_prepaid: "நன்றி! ஆன்லைன் கட்டணத்திற்கு மாற்றுவதற்கான கோரிக்கை அனுப்பப்பட்டது.",
      reject_prepaid: "பரவாயில்லை. உங்கள் கட்டண முறை COD ஆகவே இருக்கும்.",
      confirm_rto: "நன்றி! உங்கள் பார்சலை திருப்பி அனுப்புவதற்கான கோரிக்கை அனுப்பப்பட்டது.",
      reject_rto: "சரி. உங்கள் பார்சல் திருப்பி அனுப்பப்படாது.",
      cod_not_ready: "பரவாயில்லை. உங்கள் டெலிவரியை மறுதிட்டமிட விரும்புகிறீர்களா?",
      unknown: "மன்னிக்கவும், உங்கள் செய்தி புரியவில்லை. உங்கள் டெலிவரி பிரச்சினையைச் சொல்லுங்கள்.",
    },
  };

  return translations[language]?.[intent] || null;
}

function generateReply(intent, language = "en") {
  const translatedReply = translateReply(intent, language);

  if (translatedReply) {
    return translatedReply;
  }
  const replies = {
    opt_out:
      "We will stop sending you delivery messages. Thank you.",

    rto:
      "Would you like us to return this shipment? Please reply Yes or No.",

    reattempt:
      "Sure! Which date and delivery time slot would work best for you?",

    reattempt_slot:
      "Got it! Your preferred delivery slot is noted. We still need to confirm the delivery date.",

      reattempt_date:
  "Thank you! Your preferred delivery date is noted. We will check the available delivery slot.",

  confirm_reattempt:
  "Thank you! Your delivery rescheduling request is ready. We will check availability before confirming your delivery.",

reject_reattempt:
  "No problem! Please share another preferred delivery date or time slot.",

  confirm_address:
  "Thank you for confirming your updated address.",

reject_address:
  "No problem. Your address has not been changed. You can provide a new address if needed.",

  confirm_rto:
  "Thank you for confirming. We will submit your return request.",

reject_rto:
  "No problem. Your shipment will not be marked for return.",

  address_update:
  "Sure! Let's update your delivery address. Please share your house number, street name, and area.",
  address_landmark:
  "Please share a nearby landmark for your delivery address.",

address_city:
  "Please tell me your city.",

address_pincode:
  "Please enter your six-digit pincode.",

    prepaid:
  "Would you like to change your payment method from COD to prepaid? Please reply Yes or No.",

confirm_prepaid:
  "Thank you for confirming. We will update your payment method to prepaid.",

reject_prepaid:
  "No problem. Your payment method will remain Cash on Delivery.",

    cod_not_ready:
      "No problem. Would you prefer to reschedule your delivery?",

       handoff:
      "I understand. I'm connecting you with our customer support team. They will assist you with your delivery.",

    unknown:
      "Sorry, I didn't understand that. Could you please explain your delivery issue?"
  };

  return replies[intent] || replies.unknown;
}

function convertToISODate(dateText) {
  const text = dateText.toLowerCase().trim();

  const today = new Date();

  const todayIST = new Date(
    today.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    }) + "T00:00:00+05:30"
  );

 if (
  text.includes("today") ||
  text.includes("aaj") ||
  text.includes("आज") ||
  text.includes("இன்று")
) {
    return todayIST.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
  }

if (
  text.includes("tomorrow") ||
  text.includes("kal") ||
  text.includes("कल") ||
  text.includes("நாளை")
) {
  const tomorrow = new Date(
  today.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  }) + "T00:00:00Z"
);

  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  return tomorrow.toISOString().slice(0, 10);
}

  const match = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/
  );

  if (!match) return null;

  const months = [
    "january", "february", "march", "april",
    "may", "june", "july", "august",
    "september", "october", "november", "december"
  ];

  const day = Number(match[1]);
  const month = months.indexOf(match[2]);
  const year = todayIST.getUTCFullYear();

  const date = new Date(Date.UTC(year, month, day));

  if (
    date.getUTCDate() !== day ||
    date.getUTCMonth() !== month
  ) {
    return null;
  }

  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}


module.exports = {
  detectIntent,
  detectLanguage,
  generateReply,
  convertToISODate,
};