/* Easy mode: picture-first screens, English / Hindi / Kannada, read-aloud, tap-only flows */
const I18N = {
  en: {
    startTitle: 'What do you want to do?', needFood: 'I NEED FOOD', needFoodSub: 'See free food near you', giveFood: 'I HAVE FOOD TO GIVE', giveFoodSub: 'Tell hungry people now',
    helpOut: 'I WANT TO HELP', helpOutSub: 'Volunteer or NGO', freeFood: 'Free food near you', meals: 'meals', km: 'km', min: 'min walk', hurry: 'Hurry', left: 'left',
    takeMe: 'Take me there', call: 'Call', askFood: 'Nobody near me? Ask for food', howMany: 'How many people need food?', phoneOpt: 'Your phone number (optional)', sendReq: 'SEND',
    thanks: 'Thank you! Help is on the way.', thanksSub: 'NGOs and volunteers near you have been told.', noFood: 'No free food right now. Tap the red button to ask for help.',
    allowLoc: 'Tap here to allow your location', usingLoc: 'Using your location', places: 'places with free food', seeThem: 'See them',
    g1: 'What food do you have?', g2: 'How many people can eat?', g3: 'How long is the food good for?', g4: 'Is the food safe? Tick all 4', g5: 'Where can they collect it?',
    sendFood: 'SEND - TELL NGOs NOW', back: 'Back', people: 'people', hours: 'hours', c1: 'Cooked today', c2: 'Clean boxes', c3: 'Smells fresh', c4: 'Labelled',
    doneGive: 'Done! NGOs are being told.', giveMore: 'Give more food', signFirst: 'Please sign in as a donor first', signIn: 'Sign in', whereHint: 'Example: Hostel gate',
    reqTitle: 'People who need food', iHelped: 'I helped', directions: 'Directions', noReq: 'Nobody is waiting right now. Thank you for checking!', ago: 'ago',
    f1: 'Rice & Dal', f2: 'Roti & Sabzi', f3: 'Biryani', f4: 'Bakery / Snacks', next: 'Next', easy: 'Easy mode', peopleWaiting: 'people waiting for food',
    nav_start: 'Start Here', nav_need: 'Find Food', nav_give: 'Give Food (Easy)', nav_requests: 'Food Requests',
  },
  hi: {
    startTitle: 'आप क्या करना चाहते हैं?', needFood: 'मुझे खाना चाहिए', needFoodSub: 'आसपास मुफ़्त खाना देखें', giveFood: 'मेरे पास देने के लिए खाना है', giveFoodSub: 'भूखे लोगों को अभी बताएँ',
    helpOut: 'मैं मदद करना चाहता हूँ', helpOutSub: 'स्वयंसेवक या संस्था', freeFood: 'आपके पास मुफ़्त खाना', meals: 'खाने', km: 'कि.मी.', min: 'मिनट पैदल', hurry: 'जल्दी करें', left: 'बचे हैं',
    takeMe: 'मुझे वहाँ ले चलो', call: 'फ़ोन करें', askFood: 'पास में कुछ नहीं? खाना माँगें', howMany: 'कितने लोगों को खाना चाहिए?', phoneOpt: 'आपका फ़ोन नंबर (ज़रूरी नहीं)', sendReq: 'भेजें',
    thanks: 'धन्यवाद! मदद आ रही है।', thanksSub: 'आपके पास के स्वयंसेवकों को बता दिया गया है।', noFood: 'अभी कोई मुफ़्त खाना नहीं है। मदद के लिए लाल बटन दबाएँ।',
    allowLoc: 'अपनी जगह की अनुमति देने के लिए यहाँ दबाएँ', usingLoc: 'आपकी जगह इस्तेमाल हो रही है', places: 'जगह जहाँ मुफ़्त खाना है', seeThem: 'देखें',
    g1: 'कौन सा खाना है?', g2: 'कितने लोग खा सकते हैं?', g3: 'खाना कितनी देर तक ठीक है?', g4: 'क्या खाना सुरक्षित है? चारों पर निशान लगाएँ', g5: 'खाना कहाँ से मिलेगा?',
    sendFood: 'भेजें - संस्थाओं को अभी बताएँ', back: 'पीछे', people: 'लोग', hours: 'घंटे', c1: 'आज बना है', c2: 'साफ़ डिब्बे', c3: 'ताज़ी खुशबू', c4: 'लेबल लगा है',
    doneGive: 'हो गया! संस्थाओं को बता दिया गया है।', giveMore: 'और खाना दें', signFirst: 'पहले दाता के रूप में साइन इन करें', signIn: 'साइन इन', whereHint: 'जैसे: हॉस्टल का गेट',
    reqTitle: 'खाना चाहने वाले लोग', iHelped: 'मैंने मदद की', directions: 'रास्ता', noReq: 'अभी कोई इंतज़ार में नहीं है। देखने के लिए धन्यवाद!', ago: 'पहले',
    f1: 'चावल-दाल', f2: 'रोटी-सब्ज़ी', f3: 'बिरयानी', f4: 'बेकरी / नाश्ता', next: 'आगे', easy: 'आसान मोड', peopleWaiting: 'लोग खाने का इंतज़ार कर रहे हैं',
    nav_start: 'यहाँ से शुरू करें', nav_need: 'खाना चाहिए', nav_give: 'खाना दें', nav_requests: 'भूखे लोग', nav_overview: 'होम', nav_explore: 'नक्शा', nav_insights: 'आँकड़े', nav_roadmap: 'आगे की योजना',
    nav_dashboard: 'डैशबोर्ड', nav_post: 'खाना पोस्ट करें', nav_mylistings: 'मेरे पोस्ट', nav_pickups: 'मेरे पिकअप', nav_moderation: 'सभी पोस्ट', nav_users: 'उपयोगकर्ता',
  },
  kn: {
    startTitle: 'ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?', needFood: 'ನನಗೆ ಊಟ ಬೇಕು', needFoodSub: 'ಹತ್ತಿರದ ಉಚಿತ ಊಟ ನೋಡಿ', giveFood: 'ನನ್ನ ಬಳಿ ಕೊಡಲು ಊಟವಿದೆ', giveFoodSub: 'ಹಸಿದವರಿಗೆ ಈಗಲೇ ತಿಳಿಸಿ',
    helpOut: 'ನಾನು ಸಹಾಯ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ', helpOutSub: 'ಸ್ವಯಂಸೇವಕ ಅಥವಾ ಸಂಸ್ಥೆ', freeFood: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಉಚಿತ ಊಟ', meals: 'ಊಟ', km: 'ಕಿ.ಮೀ', min: 'ನಿಮಿಷ ನಡಿಗೆ', hurry: 'ಬೇಗ ಮಾಡಿ', left: 'ಉಳಿದಿದೆ',
    takeMe: 'ನನ್ನನ್ನು ಅಲ್ಲಿಗೆ ಕರೆದುಕೊಂಡು ಹೋಗಿ', call: 'ಕರೆ ಮಾಡಿ', askFood: 'ಹತ್ತಿರ ಏನೂ ಇಲ್ಲವೇ? ಊಟ ಕೇಳಿ', howMany: 'ಎಷ್ಟು ಜನರಿಗೆ ಊಟ ಬೇಕು?', phoneOpt: 'ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)', sendReq: 'ಕಳುಹಿಸಿ',
    thanks: 'ಧನ್ಯವಾದ! ಸಹಾಯ ಬರುತ್ತಿದೆ.', thanksSub: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಸ್ವಯಂಸೇವಕರಿಗೆ ತಿಳಿಸಲಾಗಿದೆ.', noFood: 'ಈಗ ಉಚಿತ ಊಟ ಇಲ್ಲ. ಸಹಾಯಕ್ಕಾಗಿ ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.',
    allowLoc: 'ನಿಮ್ಮ ಸ್ಥಳದ ಅನುಮತಿ ನೀಡಲು ಇಲ್ಲಿ ಒತ್ತಿ', usingLoc: 'ನಿಮ್ಮ ಸ್ಥಳ ಬಳಸಲಾಗುತ್ತಿದೆ', places: 'ಉಚಿತ ಊಟ ಇರುವ ಸ್ಥಳಗಳು', seeThem: 'ನೋಡಿ',
    g1: 'ಯಾವ ಊಟ ಇದೆ?', g2: 'ಎಷ್ಟು ಜನ ತಿನ್ನಬಹುದು?', g3: 'ಊಟ ಎಷ್ಟು ಹೊತ್ತು ಚೆನ್ನಾಗಿರುತ್ತದೆ?', g4: 'ಊಟ ಸುರಕ್ಷಿತವೇ? ನಾಲ್ಕಕ್ಕೂ ಟಿಕ್ ಮಾಡಿ', g5: 'ಊಟ ಎಲ್ಲಿ ಸಿಗುತ್ತದೆ?',
    sendFood: 'ಕಳುಹಿಸಿ - ಸಂಸ್ಥೆಗಳಿಗೆ ಈಗಲೇ ತಿಳಿಸಿ', back: 'ಹಿಂದೆ', people: 'ಜನ', hours: 'ಗಂಟೆ', c1: 'ಇಂದು ಮಾಡಿದ್ದು', c2: 'ಶುದ್ಧ ಡಬ್ಬಿಗಳು', c3: 'ತಾಜಾ ವಾಸನೆ', c4: 'ಲೇಬಲ್ ಇದೆ',
    doneGive: 'ಆಯಿತು! ಸಂಸ್ಥೆಗಳಿಗೆ ತಿಳಿಸಲಾಗಿದೆ.', giveMore: 'ಇನ್ನಷ್ಟು ಊಟ ಕೊಡಿ', signFirst: 'ಮೊದಲು ದಾನಿಯಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ', signIn: 'ಸೈನ್ ಇನ್', whereHint: 'ಉದಾ: ಹಾಸ್ಟೆಲ್ ಗೇಟ್',
    reqTitle: 'ಊಟ ಬೇಕಾದ ಜನರು', iHelped: 'ನಾನು ಸಹಾಯ ಮಾಡಿದೆ', directions: 'ದಾರಿ', noReq: 'ಈಗ ಯಾರೂ ಕಾಯುತ್ತಿಲ್ಲ. ನೋಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ!', ago: 'ಹಿಂದೆ',
    f1: 'ಅನ್ನ-ಸಾರು', f2: 'ರೊಟ್ಟಿ-ಪಲ್ಯ', f3: 'ಬಿರಿಯಾನಿ', f4: 'ಬೇಕರಿ / ತಿಂಡಿ', next: 'ಮುಂದೆ', easy: 'ಸುಲಭ ಮೋಡ್', peopleWaiting: 'ಜನ ಊಟಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದಾರೆ',
    nav_start: 'ಇಲ್ಲಿಂದ ಪ್ರಾರಂಭಿಸಿ', nav_need: 'ಊಟ ಬೇಕು', nav_give: 'ಊಟ ಕೊಡಿ', nav_requests: 'ಹಸಿದ ಜನರು', nav_overview: 'ಮುಖಪುಟ', nav_explore: 'ನಕ್ಷೆ', nav_insights: 'ಅಂಕಿಅಂಶ', nav_roadmap: 'ಮುಂದಿನ ಯೋಜನೆ',
    nav_dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', nav_post: 'ಊಟ ಪೋಸ್ಟ್ ಮಾಡಿ', nav_mylistings: 'ನನ್ನ ಪೋಸ್ಟ್', nav_pickups: 'ನನ್ನ ಪಿಕಪ್', nav_moderation: 'ಎಲ್ಲಾ ಪೋಸ್ಟ್', nav_users: 'ಬಳಕೆದಾರರು',
  },
};
Object.assign(I18N.en, {
  person: 'person', reqExpired: 'This request expired after 3 hours without a helper. Please call a helpline below, or ask again.', askAgain: 'Ask again', dismiss: 'Dismiss', expiredBadge: 'Expired',
  needFood: 'Find food', needFoodSub: 'Free food near you, with directions', giveFood: 'Donate food', giveFoodSub: 'Share leftovers in a few taps', helpOut: 'Volunteer', helpOutSub: 'Pick up and deliver for NGOs',
  freeFood: 'Free food near you', askFood: 'Nobody near me? Ask for food', sendReq: 'Send request', sendFood: 'Post this food now', takeMe: 'Directions', min: 'min walk',
  open: 'Open', kicker: 'Community food sharing', heroTitle: "Good food shouldn't go to waste.", heroSub: 'Campus kitchens and canteens share their surplus meals with people nearby, in minutes, while it is still fresh.',
  ctaFind: 'Find food near me', ctaGive: 'Donate surplus food', availNow: 'Available now', seeAll: 'See all', statMeals: 'Meals shared', statKg: 'Food rescued', statNow: 'Available now',
  howTitle: 'How it works', how1t: 'Surplus is posted', how1d: 'A mess or canteen lists leftover food and how long it stays safe.', how2t: 'Matched nearby', how2d: 'The most urgent food closest to you shows first, ranked by distance and expiry.',
  how3t: 'Verified handover', how3d: 'An NGO claims it and a 4-digit PIN confirms the pickup.', langLabel: 'Language', helplines: 'Helplines and community kitchens', helplinesSub: 'Call these directly if you need a meal today.',
  reqPrivacy: 'Your location and number are shared only with donors, NGOs and volunteers who can help.', trackTitle: 'Your request', tr1: 'Request received', tr1d: 'NGOs and volunteers near you have been alerted.',
  tr2: 'A helper is on the way', tr2d: 'Waiting for someone nearby to accept. This usually takes a few minutes.', tr3: 'Help has arrived', tr3d: 'We hope the meal helps. Thank you for using CampusFoodShare.',
  cancelReq: 'Cancel request', noReqYet: 'You have not asked for food yet.', accept: 'I will help', meanwhile: 'Free food near you in the meantime', cancelled: 'This request was cancelled.', helperComing: 'is coming to help you',
  directions: 'Directions', call: 'Call', noFoodNear: 'No free food is listed near you right now. You can ask for help below or call a helpline.', peopleWaiting: 'people waiting for food', seeThem: 'See all',
  nav_start: 'Start Here', nav_need: 'Find Food', nav_track: 'My Request', nav_give: 'Donate Food', nav_requests: 'Food Requests',
});
Object.assign(I18N.hi, {
  person: 'व्यक्ति', reqExpired: 'किसी के न आने से यह अनुरोध 3 घंटे बाद समाप्त हो गया। नीचे हेल्पलाइन पर फ़ोन करें, या फिर से माँगें।', askAgain: 'फिर से माँगें', dismiss: 'हटाएँ', expiredBadge: 'समाप्त',
  needFood: 'खाना खोजें', needFoodSub: 'आसपास मुफ़्त खाना, रास्ते के साथ', giveFood: 'खाना दें', giveFoodSub: 'बचा हुआ खाना कुछ टैप में बाँटें', helpOut: 'स्वयंसेवक बनें', helpOutSub: 'संस्थाओं के लिए खाना पहुँचाएँ',
  freeFood: 'आपके पास मुफ़्त खाना', askFood: 'पास में कुछ नहीं? खाना माँगें', sendReq: 'अनुरोध भेजें', takeMe: 'रास्ता', open: 'खोलें', kicker: 'समुदाय में खाना बाँटें', heroTitle: 'अच्छा खाना बर्बाद नहीं होना चाहिए।',
  heroSub: 'कैंपस की रसोइयाँ और कैंटीन अपना बचा हुआ खाना आसपास के लोगों से मिनटों में साझा करते हैं, जब तक वह ताज़ा है।', ctaFind: 'मेरे पास खाना खोजें', ctaGive: 'बचा हुआ खाना दें', availNow: 'अभी उपलब्ध', seeAll: 'सब देखें',
  statMeals: 'खाने बाँटे गए', statKg: 'खाना बचाया', statNow: 'अभी उपलब्ध', howTitle: 'यह कैसे काम करता है', how1t: 'खाना पोस्ट होता है', how1d: 'रसोई या कैंटीन बचा हुआ खाना और उसकी समय-सीमा डालती है।',
  how2t: 'पास का मिलान', how2d: 'दूरी और समाप्ति समय के आधार पर सबसे ज़रूरी खाना सबसे ऊपर दिखता है।', how3t: 'सुरक्षित सुपुर्दगी', how3d: 'संस्था दावा करती है और 4 अंकों के पिन से लेना पक्का होता है।', langLabel: 'भाषा',
  helplines: 'हेल्पलाइन और सामुदायिक रसोई', helplinesSub: 'आज खाना चाहिए तो सीधे फ़ोन करें।', reqPrivacy: 'आपकी जगह और नंबर सिर्फ़ मदद कर सकने वाली संस्थाओं और स्वयंसेवकों को दिखता है।',
  trackTitle: 'आपका अनुरोध', tr1: 'अनुरोध मिल गया', tr1d: 'आपके पास की संस्थाओं और स्वयंसेवकों को बता दिया गया है।', tr2: 'कोई मदद के लिए आ रहा है', tr2d: 'आसपास कोई स्वीकार करे, इसका इंतज़ार है। इसमें कुछ मिनट लगते हैं।',
  tr3: 'मदद पहुँच गई', tr3d: 'उम्मीद है खाना काम आएगा। धन्यवाद।', cancelReq: 'अनुरोध रद्द करें', noReqYet: 'आपने अभी तक खाना नहीं माँगा है।', accept: 'मैं मदद करूँगा', meanwhile: 'तब तक आपके पास मुफ़्त खाना',
  cancelled: 'यह अनुरोध रद्द कर दिया गया।', helperComing: 'आपकी मदद के लिए आ रहे हैं', noFoodNear: 'अभी आपके पास कोई मुफ़्त खाना नहीं है। नीचे से मदद माँगें या हेल्पलाइन पर फ़ोन करें।',
  nav_track: 'मेरा अनुरोध',
});
Object.assign(I18N.kn, {
  person: 'ವ್ಯಕ್ತಿ', reqExpired: 'ಯಾರೂ ಬಾರದ ಕಾರಣ ಈ ವಿನಂತಿ 3 ಗಂಟೆಗಳ ನಂತರ ಮುಗಿದಿದೆ. ಕೆಳಗಿನ ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ, ಅಥವಾ ಮತ್ತೆ ಕೇಳಿ.', askAgain: 'ಮತ್ತೆ ಕೇಳಿ', dismiss: 'ತೆಗೆದುಹಾಕಿ', expiredBadge: 'ಮುಗಿದಿದೆ',
  needFood: 'ಊಟ ಹುಡುಕಿ', needFoodSub: 'ಹತ್ತಿರದ ಉಚಿತ ಊಟ, ದಾರಿಯೊಂದಿಗೆ', giveFood: 'ಊಟ ಕೊಡಿ', giveFoodSub: 'ಉಳಿದ ಊಟವನ್ನು ಕೆಲವೇ ಟ್ಯಾಪ್‌ಗಳಲ್ಲಿ ಹಂಚಿ', helpOut: 'ಸ್ವಯಂಸೇವಕರಾಗಿ', helpOutSub: 'ಸಂಸ್ಥೆಗಳಿಗೆ ಊಟ ತಲುಪಿಸಿ',
  freeFood: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಉಚಿತ ಊಟ', askFood: 'ಹತ್ತಿರ ಏನೂ ಇಲ್ಲವೇ? ಊಟ ಕೇಳಿ', sendReq: 'ವಿನಂತಿ ಕಳುಹಿಸಿ', takeMe: 'ದಾರಿ', open: 'ತೆರೆಯಿರಿ', kicker: 'ಸಮುದಾಯದ ಊಟ ಹಂಚಿಕೆ', heroTitle: 'ಒಳ್ಳೆಯ ಊಟ ವ್ಯರ್ಥವಾಗಬಾರದು.',
  heroSub: 'ಕ್ಯಾಂಪಸ್ ಅಡುಗೆಮನೆ ಮತ್ತು ಕ್ಯಾಂಟೀನ್‌ಗಳು ಉಳಿದ ಊಟವನ್ನು ಹತ್ತಿರದ ಜನರೊಂದಿಗೆ ನಿಮಿಷಗಳಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳುತ್ತವೆ, ಅದು ತಾಜಾ ಇರುವಾಗಲೇ.', ctaFind: 'ನನ್ನ ಹತ್ತಿರ ಊಟ ಹುಡುಕಿ', ctaGive: 'ಉಳಿದ ಊಟ ಕೊಡಿ', availNow: 'ಈಗ ಲಭ್ಯ', seeAll: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ',
  statMeals: 'ಊಟ ಹಂಚಲಾಗಿದೆ', statKg: 'ಊಟ ಉಳಿಸಲಾಗಿದೆ', statNow: 'ಈಗ ಲಭ್ಯ', howTitle: 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ', how1t: 'ಊಟ ಪೋಸ್ಟ್ ಆಗುತ್ತದೆ', how1d: 'ಅಡುಗೆಮನೆ ಅಥವಾ ಕ್ಯಾಂಟೀನ್ ಉಳಿದ ಊಟ ಮತ್ತು ಅದರ ಸಮಯ ಮಿತಿಯನ್ನು ಹಾಕುತ್ತದೆ.',
  how2t: 'ಹತ್ತಿರದ ಹೊಂದಾಣಿಕೆ', how2d: 'ದೂರ ಮತ್ತು ಮುಗಿಯುವ ಸಮಯದ ಆಧಾರದ ಮೇಲೆ ಅತ್ಯಂತ ತುರ್ತು ಊಟ ಮೇಲೆ ಕಾಣಿಸುತ್ತದೆ.', how3t: 'ಸುರಕ್ಷಿತ ಹಸ್ತಾಂತರ', how3d: 'ಸಂಸ್ಥೆ ಕ್ಲೈಮ್ ಮಾಡುತ್ತದೆ ಮತ್ತು 4 ಅಂಕಿಯ ಪಿನ್‌ನಿಂದ ಸಂಗ್ರಹಣೆ ದೃಢವಾಗುತ್ತದೆ.', langLabel: 'ಭಾಷೆ',
  helplines: 'ಸಹಾಯವಾಣಿ ಮತ್ತು ಸಮುದಾಯ ಅಡುಗೆಮನೆ', helplinesSub: 'ಇಂದು ಊಟ ಬೇಕಿದ್ದರೆ ನೇರವಾಗಿ ಕರೆ ಮಾಡಿ.', reqPrivacy: 'ನಿಮ್ಮ ಸ್ಥಳ ಮತ್ತು ಸಂಖ್ಯೆ ಸಹಾಯ ಮಾಡಬಲ್ಲ ಸಂಸ್ಥೆ ಮತ್ತು ಸ್ವಯಂಸೇವಕರಿಗೆ ಮಾತ್ರ ಕಾಣಿಸುತ್ತದೆ.',
  trackTitle: 'ನಿಮ್ಮ ವಿನಂತಿ', tr1: 'ವಿನಂತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ', tr1d: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಸಂಸ್ಥೆ ಮತ್ತು ಸ್ವಯಂಸೇವಕರಿಗೆ ತಿಳಿಸಲಾಗಿದೆ.', tr2: 'ಯಾರೋ ಸಹಾಯಕ್ಕೆ ಬರುತ್ತಿದ್ದಾರೆ', tr2d: 'ಹತ್ತಿರದ ಯಾರಾದರೂ ಒಪ್ಪಿಕೊಳ್ಳಲು ಕಾಯಲಾಗುತ್ತಿದೆ. ಕೆಲವು ನಿಮಿಷ ಬೇಕಾಗಬಹುದು.',
  tr3: 'ಸಹಾಯ ತಲುಪಿದೆ', tr3d: 'ಊಟ ಉಪಯೋಗವಾಗಲಿ ಎಂದು ಆಶಿಸುತ್ತೇವೆ. ಧನ್ಯವಾದ.', cancelReq: 'ವಿನಂತಿ ರದ್ದುಮಾಡಿ', noReqYet: 'ನೀವು ಇನ್ನೂ ಊಟ ಕೇಳಿಲ್ಲ.', accept: 'ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ', meanwhile: 'ಅಲ್ಲಿಯವರೆಗೆ ನಿಮ್ಮ ಹತ್ತಿರದ ಉಚಿತ ಊಟ',
  cancelled: 'ಈ ವಿನಂತಿಯನ್ನು ರದ್ದುಮಾಡಲಾಗಿದೆ.', helperComing: 'ನಿಮಗೆ ಸಹಾಯ ಮಾಡಲು ಬರುತ್ತಿದ್ದಾರೆ', noFoodNear: 'ಈಗ ನಿಮ್ಮ ಹತ್ತಿರ ಉಚಿತ ಊಟ ಇಲ್ಲ. ಕೆಳಗೆ ಸಹಾಯ ಕೇಳಿ ಅಥವಾ ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ.',
  nav_track: 'ನನ್ನ ವಿನಂತಿ',
});
const VOICE_LANG = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN' };
let lang = 'en';
try { lang = localStorage.getItem('cf_lang') || 'en'; } catch (e) { /* ignore */ }
if (!I18N[lang]) lang = 'en';
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
const navLabel = (id, label) => (I18N[lang] && I18N[lang]['nav_' + id]) || (lang === 'en' ? I18N.en['nav_' + id] : null) || label;
let afterLogin = '';
function landingAfterLogin(role) {
  const want = afterLogin; afterLogin = '';
  return want && NAV[role].some((n) => n[0] === want) ? want : 'dashboard';
}

/* ── language, voice, easy mode ── */
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('langSelect').value = lang;
  document.querySelectorAll('.lang-chip').forEach((c) => c.classList.toggle('active', c.dataset.lang === lang));
}
function setLang(l) {
  lang = I18N[l] ? l : 'en';
  try { localStorage.setItem('cf_lang', lang); } catch (e) { /* ignore */ }
  applyLang();
  updateAuthUI(); // re-renders the menu and the open page in the new language
}
function speak(text) {
  if (!('speechSynthesis' in window)) return showToast('Voice is not supported in this browser');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = VOICE_LANG[lang]; u.rate = 0.9;
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(u.lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function setEasy(on) {
  document.body.classList.toggle('easy', on);
  $('easyBtn').setAttribute('aria-pressed', String(on));
  $('easyBtn').classList.toggle('active', on);
  try { localStorage.setItem('cf_easy', on ? '1' : '0'); } catch (e) { /* ignore */ }
}

/* ── Landing ── */
async function loadStart() {
  const [imp, lst] = await Promise.all([api('/api/impact'), api(`/api/listings?status=posted&${locQuery()}`)]);
  if (imp.ok) {
    const m = imp.data.metrics;
    $('startStats').innerHTML = [[m.totalMealsSaved, t('statMeals')], [`${m.totalFoodRescuedKg} kg`, t('statKg')], [m.activeListingsCount, t('statNow')]]
      .map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
  }
  if (lst.ok) {
    const list = lst.data.listings.sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 4);
    $('startNow').innerHTML = list.map((l) => `<div class="now-item"><div class="now-ico">${ic('utensils')}</div><div class="now-main"><strong>${esc(l.foodTitle)}</strong><span>${esc(l.donorName)} · ${esc(l.distanceKm)} ${esc(t('km'))}</span></div><span class="badge badge-timer" data-exp2="${esc(l.useBefore)}"></span></div>`).join('')
      || `<div class="empty">${esc(t('noFoodNear'))}</div>`;
    tickExp2();
  }
}

/* ── Find food (no sign-in needed) ── */
const DIET_DOT = { Veg: '#22a45d', 'Non-Veg': '#d0342c', Vegan: '#0f9d8a', Bakery: '#d98a1e' };
const walkMins = (km) => Math.max(1, Math.round((km / 5) * 60));
const FOOD_ICON = { Veg: 'utensils', 'Non-Veg': 'flame', Vegan: 'leaf', Bakery: 'box' };
const NEED_TXT = {
  en: { walk: 'min walk', ride: 'min by vehicle', maps: 'Open in Google Maps', you: 'You are here', finding: 'Finding the road…', away: 'km by road', copied: 'Phone number copied', ask: 'Request this food' },
  hi: { walk: 'मिनट पैदल', ride: 'मिनट गाड़ी से', maps: 'Google Maps में खोलें', you: 'आप यहाँ हैं', finding: 'रास्ता खोज रहे हैं…', away: 'किमी सड़क से', copied: 'नंबर कॉपी हो गया', ask: 'यह खाना मँगाएँ' },
  kn: { walk: 'ನಿಮಿಷ ನಡಿಗೆ', ride: 'ನಿಮಿಷ ವಾಹನದಲ್ಲಿ', maps: 'Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ', you: 'ನೀವು ಇಲ್ಲಿದ್ದೀರಿ', finding: 'ದಾರಿ ಹುಡುಕುತ್ತಿದೆ…', away: 'ಕಿಮೀ ರಸ್ತೆಯಲ್ಲಿ', copied: 'ಸಂಖ್ಯೆ ನಕಲಾಗಿದೆ', ask: 'ಈ ಊಟವನ್ನು ಕೇಳಿ' },
};
const nt = (k) => (NEED_TXT[lang] || NEED_TXT.en)[k];
// walking is only a sensible suggestion for short distances
const travel = (km) => (km <= 2.5 ? `${walkMins(km)} ${nt('walk')}` : `${Math.max(1, Math.round((km * 1.3 / 22) * 60))} ${nt('ride')}`);
const gmaps = (l) => `https://www.google.com/maps/dir/?api=1&destination=${l.location.lat},${l.location.lng}&origin=${ngoLocation.lat},${ngoLocation.lng}&travelmode=${l.distanceKm <= 2.5 ? 'walking' : 'driving'}`;

let needMap = null, needPins = null, needLine = null, needItems = [], needPicked = '', needFitted = '';
function drawNeedMap() {
  const el = $('needMap');
  if (!el || !window.L) return;
  el.hidden = !needItems.length;
  if (!needItems.length) return;
  if (!needMap) {
    needMap = L.map(el, { scrollWheelZoom: false });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, attribution: 'Tiles &copy; Esri' }).addTo(needMap);
    needPins = L.layerGroup().addTo(needMap);
  }
  needMap.invalidateSize();
  needPins.clearLayers();
  const me = [ngoLocation.lat, ngoLocation.lng];
  L.marker(me, { icon: L.divIcon({ className: '', html: '<div class="pin-me"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).bindTooltip(nt('you')).addTo(needPins);
  needItems.forEach((l, i) => {
    L.marker([l.location.lat, l.location.lng], { icon: L.divIcon({ className: '', html: `<div class="pin-food ${l.id === needPicked ? 'on' : ''}"><b>${i + 1}</b></div>`, iconSize: [34, 42], iconAnchor: [17, 40] }) })
      .bindTooltip(esc(l.foodTitle)).on('click', () => showRoute(l.id)).addTo(needPins);
  });
  // only move the map when the set of food places changes, so it does not jump while someone is looking
  const key = needItems.map((l) => l.id).join();
  if (key !== needFitted) { needFitted = key; needMap.fitBounds([me, ...needItems.map((l) => [l.location.lat, l.location.lng])], { padding: [40, 40], maxZoom: 15 }); }
}
async function showRoute(id) {
  const l = needItems.find((x) => x.id === id);
  if (!l || !needMap) return;
  needPicked = id;
  document.querySelectorAll('.food-card').forEach((c) => c.classList.toggle('on', c.dataset.id === id));
  drawNeedMap();
  const bar = $('needRoute');
  bar.hidden = false;
  bar.innerHTML = `<span>${esc(nt('finding'))}</span>`;
  $('needMap').scrollIntoView({ behavior: 'smooth', block: 'center' });
  const r = await api(`/api/geo/route?from=${ngoLocation.lat},${ngoLocation.lng}&to=${l.location.lat},${l.location.lng}`);
  if (needPicked !== id) return;
  const coords = r.ok ? r.data.coords : [[ngoLocation.lat, ngoLocation.lng], [l.location.lat, l.location.lng]];
  if (needLine) needMap.removeLayer(needLine);
  needLine = L.polyline(coords, { color: '#1c7a51', weight: 6, opacity: .9, dashArray: r.ok && r.data.real ? null : '8 10' }).addTo(needMap);
  needMap.fitBounds(needLine.getBounds(), { padding: [50, 50] });
  const km = r.ok ? r.data.km : l.distanceKm;
  bar.innerHTML = `<div><strong>${esc(l.foodTitle)}</strong><span>${esc(l.location.address)} · ${esc(km)} ${esc(nt('away'))} · ${esc(travel(l.distanceKm))}</span></div><a class="big-btn go" target="_blank" rel="noopener" href="${gmaps(l)}">${ic('navigation')}${esc(nt('maps'))}</a>`;
}
document.addEventListener('click', (e) => {
  const top = e.target.closest('.food-card .food-top, .food-card .food-body');
  if (top) top.closest('.food-card').querySelector('[data-ask-food]').click();
  const go2 = e.target.closest('[data-road]');
  if (go2) return showRoute(go2.dataset.road);
  const call = e.target.closest('[data-copy-phone]');
  // a laptop cannot place a call, so copy the number there; phones dial as normal
  if (call && !matchMedia('(pointer: coarse)').matches && navigator.clipboard) {
    e.preventDefault();
    navigator.clipboard.writeText(call.dataset.copyPhone).then(() => showToast(`${nt('copied')}: ${call.dataset.copyPhone}`), () => showToast(call.dataset.copyPhone));
  }
});

async function loadNeed() {
  const note = $('needLoc');
  if (gpsBlocked) {
    note.className = 'big-note bad';
    note.innerHTML = `${ic('pin')}<span>${esc(t('allowLoc'))}</span><button class="big-btn" data-loc="1" style="margin-left:auto;min-height:36px">Allow</button>`;
  } else {
    note.className = `loc-chip ${watchId !== null && gpsAcc ? 'good' : ''}`;
    note.innerHTML = `${ic('pin')}<span>${esc(t('usingLoc'))}${gpsAcc ? ` (±${Math.round(gpsAcc)} m)` : ''}</span>`;
  }
  const [r, dir] = await Promise.all([api(`/api/listings?status=posted&${locQuery()}`), api('/api/directory')]);
  if (r.ok) {
    needItems = r.data.listings.sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 10);
    $('needList').innerHTML = needItems.map((l, i) => {
      const phone = String(l.donorPhone || '').replace(/[^\d+]/g, '');
      const say = `${l.foodTitle}. ${l.quantityMeals} ${t('meals')}. ${l.distanceKm} ${t('km')}. ${travel(l.distanceKm)}.`;
      const kind = DIET_DOT[l.foodType] ? l.foodType : 'Veg';
      return `<article class="food-card ${l.id === needPicked ? 'on' : ''}" data-id="${esc(l.id)}">
        <div class="food-top" style="--kind:${DIET_DOT[kind]}"><span class="food-num">${i + 1}</span><span class="food-ico">${ic(FOOD_ICON[kind])}</span><span class="food-kind">${esc(kind)}</span><span class="pill timer" data-exp2="${esc(l.useBefore)}"></span></div>
        <div class="food-body"><h3>${esc(l.foodTitle)}</h3><p>${esc(l.donorName)} · ${esc(l.location.address)}</p>
          <div class="food-facts"><div><b>${esc(l.quantityMeals)}</b><span>${esc(t('meals'))}</span></div><div><b>${esc(l.distanceKm)} ${esc(t('km'))}</b><span>${esc(travel(l.distanceKm))}</span></div></div></div>
        <div class="food-ask"><button type="button" class="big-btn go" data-ask-food="${esc(l.id)}" data-title="${esc(l.foodTitle)}" data-lat="${esc(ngoLocation.lat)}" data-lng="${esc(ngoLocation.lng)}">🙏 ${esc(nt('ask'))}</button></div>
        <div class="food-actions"><button type="button" class="big-btn call" data-road="${esc(l.id)}">${ic('navigation')}${esc(t('takeMe'))}</button>${phone ? `<a class="big-btn call" href="tel:${esc(phone)}" data-copy-phone="${esc(phone)}" title="${esc(phone)}">${ic('phone')}${esc(t('call'))}</a>` : ''}<span class="big-btn say speak" role="button" tabindex="0" data-speak-text="${esc(say)}" title="Listen">${ic('volume')}</span></div>
      </article>`;
    }).join('') || `<div class="big-note wait">${esc(t('noFoodNear'))}</div>`;
    if (!needItems.some((l) => l.id === needPicked)) { needPicked = ''; $('needRoute').hidden = true; if (needLine) { needMap.removeLayer(needLine); needLine = null; } }
    tickExp2();
    drawNeedMap();
  }
  if (dir.ok) {
    $('helplines').innerHTML = dir.data.directory.map((h) => {
      const ph = String(h.phone).replace(/[^\d+]/g, '');
      return `<div class="helpline"><div><strong>${esc(h.name)}</strong><span>${esc(h.area)} · ${esc(h.hours)}</span></div><a class="big-btn call" href="tel:${esc(ph)}" data-copy-phone="${esc(ph)}">${ic('phone')}${esc(h.phone)}</a></div>`;
    }).join('');
  }
}
function tickExp2() {
  document.querySelectorAll('[data-exp2]').forEach((el) => {
    const ms = new Date(el.dataset.exp2) - Date.now();
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    el.textContent = ms <= 0 ? '0' : `${h > 0 ? `${h}h ` : ''}${m}m ${t('left')}`;
    el.classList.toggle('urgent', ms > 0 && ms < 3600000);
  });
}

/* ── Ask for food, then follow the request ── */
let reqPeople = 1;
function openReq() {
  reqPeople = 1;
  document.querySelectorAll('#reqPeople .num-btn').forEach((b) => b.classList.toggle('active', b.dataset.people === '1'));
  $('reqModal').classList.add('active');
}
async function sendReq() {
  const r = await api('/api/requests', { method: 'POST', body: { people: reqPeople, name: $('reqName').value, phone: $('reqPhone').value, note: $('reqNote').value, lat: ngoLocation.lat, lng: ngoLocation.lng } });
  if (!r.ok) return showToast(r.data.error || 'Could not send. Please try again.');
  try { localStorage.setItem('cf_req', r.data.id); } catch (err) { /* ignore */ }
  updateAuthUI();
  $('reqModal').classList.remove('active'); $('reqName').value = ''; $('reqPhone').value = ''; $('reqNote').value = '';
  showToast(t('tr1'));
  speak(`${t('tr1')}. ${t('tr1d')}`);
  go('track');
}
async function loadTrack() {
  const el = $('trackBody');
  let id = null; try { id = localStorage.getItem('cf_req'); } catch (err) { /* ignore */ }
  const empty = () => { el.innerHTML = `<div class="panel"><h2>${esc(t('trackTitle'))}</h2><p class="muted" style="margin:6px 0 14px">${esc(t('noReqYet'))}</p><button class="btn btn-primary" data-tile="need">${esc(t('ctaFind'))}</button></div>`; };
  if (!id) return empty();
  const r = await api(`/api/requests/${encodeURIComponent(id)}`);
  if (!r.ok) { try { localStorage.removeItem('cf_req'); } catch (err) { /* ignore */ } updateAuthUI(); return; }
  const q = r.data.request;
  const open = q.status === 'open', acc = q.status === 'accepted', helped = q.status === 'helped', cancelled = q.status === 'cancelled', expired = q.status === 'expired';
  const closed = cancelled || expired || helped;
  const dir = expired ? await api('/api/directory') : null;
  const step = (n, done, now, title, desc) => `<div class="track-step ${done ? 'done' : now ? 'now' : ''}"><span class="tdot">${done ? ic('check') : n}</span><div><h4>${esc(title)}</h4><p>${desc}</p></div></div>`;
  const hp = q.acceptedBy;
  const helperDesc = hp ? `<strong>${esc(hp.name)}</strong>${hp.org ? `, ${esc(hp.org)}` : ''} ${esc(t('helperComing'))}.${hp.phone ? ` <a href="tel:${esc(String(hp.phone).replace(/[^\d+]/g, ''))}">${esc(hp.phone)}</a>` : ''}` : esc(t('tr2d'));
  const lst = await api(`/api/listings?status=posted&${locQuery()}`);
  const near = lst.ok ? lst.data.listings.sort((x, y) => x.distanceKm - y.distanceKm).slice(0, 2) : [];
  el.innerHTML = `<div class="two-col"><div class="panel">
      <div class="panel-head"><div><h2>${esc(t('trackTitle'))}</h2><p class="muted">#${esc(q.id.slice(-6).toUpperCase())} · ${esc(q.people)} ${esc(q.people === 1 ? t('person') : t('people'))} · ${esc(timeAgo(q.createdAt))}</p></div>${expired ? `<span class="badge">${esc(t('expiredBadge'))}</span>` : cancelled ? '<span class="badge">Cancelled</span>' : helped ? '<span class="badge badge-posted">Helped</span>' : acc ? '<span class="badge badge-claimed">On the way</span>' : '<span class="badge badge-claimed">Waiting</span>'}</div>
      ${expired ? `<div class="big-note wait">${esc(t('reqExpired'))}</div><div>${dir && dir.ok ? dir.data.directory.map((h) => `<div class="helpline"><div><strong>${esc(h.name)}</strong><span>${esc(h.area)} · ${esc(h.hours)}</span></div><a class="big-btn call" href="tel:${esc(String(h.phone).replace(/[^\d+]/g, ''))}">${ic('phone')}${esc(h.phone)}</a></div>`).join('') : ''}</div>` : cancelled ? `<div class="big-note">${esc(t('cancelled'))}</div>` : `<div class="track-steps">${step(1, true, false, t('tr1'), esc(t('tr1d')))}${step(2, acc || helped, open, t('tr2'), helperDesc)}${step(3, helped, false, t('tr3'), esc(t('tr3d')))}</div>`}
      <div class="action-row" style="margin-top:6px">${(open || acc) ? `<button class="btn btn-danger" data-cancel-req="${esc(q.id)}">${esc(t('cancelReq'))}</button>` : `<button class="btn btn-primary" data-ask="1">${esc(t('askAgain'))}</button><button class="btn btn-ghost" data-dismiss-req="1">${esc(t('dismiss'))}</button>`}</div>
    </div>
    <div class="panel"><h2>${esc(t('meanwhile'))}</h2><div class="mini-list" style="margin-top:8px">${near.map((l) => `<div class="mini"><div><strong>${esc(l.foodTitle)}</strong><small>${esc(l.distanceKm)} ${esc(t('km'))} · ${walkMins(l.distanceKm)} ${esc(t('min'))}</small></div><div class="right"><a class="big-btn go" style="min-height:36px;padding:0 12px" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.location.lat},${l.location.lng}&travelmode=walking">${ic('navigation')}${esc(t('takeMe'))}</a></div></div>`).join('') || `<div class="empty">${esc(t('noFoodNear'))}</div>`}</div></div></div>`;
}

/* ── Donate food wizard ── */
const FOODS = [['utensils', 'f1', 'Steamed Rice, Dal Tadka & Veg Curry', 'Veg'], ['leaf', 'f2', 'Chapati, Sabzi & Jeera Rice', 'Veg'], ['flame', 'f3', 'Biryani & Raita', 'Non-Veg'], ['box', 'f4', 'Bakery & Snacks Packs', 'Bakery']];
const MEAL_CHOICES = [10, 25, 50, 100, 200];
const HOUR_CHOICES = [[1.5, '1½'], [2.5, '2½'], [4, '4']];
const CHECKS = [['c1', 'flame'], ['c2', 'box'], ['c3', 'leaf'], ['c4', 'tag']];
function newGive() { return { step: 1, food: null, meals: null, hours: null, checks: [false, false, false, false], done: false, sending: false, target: '', veh: '', dist: {}, trackId: '' }; }
let give = newGive();

function renderGive() {
  const el = $('giveBody');
  if (!currentUser || !['donor', 'admin'].includes(currentUser.role)) {
    el.innerHTML = `<div class="big-note bad">${esc(t('signFirst'))}</div><button class="big-cta cta-green" data-tile="give"><b>${esc(t('signIn'))}</b></button>`;
    return;
  }
  if (give.done) {
    el.innerHTML = `<div class="panel req-done"><div class="now-ico" style="margin:0 auto;width:60px;height:60px">${ic('check')}</div><h3>${esc(t('doneGive'))}</h3><p class="muted">It is now live on the public website for people nearby.</p><div class="action-row" style="justify-content:center;margin-top:14px">${give.trackId ? `<a class="btn btn-primary" href="/track.html?id=${esc(give.trackId)}" target="_blank" rel="noopener">🚚 Track on the map</a>` : ''}<a class="btn btn-ghost" href="/#food-listings" target="_blank" rel="noopener">See it on the website</a><button class="btn btn-primary" data-give="again">${esc(t('giveMore'))}</button><button class="btn btn-ghost" data-go="mylistings">${esc(navLabel('mylistings', 'My Listings'))}</button></div></div>`;
    return;
  }
  const s = give.step;
  const dots = [1, 2, 3, 4, 5].map((n) => `<i class="${n < s ? 'done' : n === s ? 'now' : ''}"></i>`).join('');
  let body = '';
  const choice = (on, attrs, icon, big, small) => `<button class="choice ${on ? 'on' : ''}" ${attrs}><span class="ci">${ic(icon)}</span><b>${big}</b>${small ? `<small>${small}</small>` : ''}</button>`;
  if (s === 1) body = `<div class="choice-grid">${FOODS.map((f, i) => choice(give.food === i, `data-give="food" data-i="${i}"`, f[0], esc(t(f[1])), '')).join('')}</div>`;
  if (s === 2) body = `<div class="choice-grid">${MEAL_CHOICES.map((n) => choice(give.meals === n, `data-give="meals" data-v="${n}"`, 'users', n, esc(t('people')))).join('')}</div>`;
  if (s === 3) body = `<div class="choice-grid">${HOUR_CHOICES.map(([v, label]) => choice(give.hours === v, `data-give="hours" data-v="${v}"`, 'clock', label, esc(t('hours')))).join('')}</div>`;
  if (s === 4) {
    body = `<div class="choice-grid">${CHECKS.map(([k, icon], i) => choice(give.checks[i], `data-give="check" data-i="${i}"`, icon, esc(t(k)), give.checks[i] ? ic('check') : '')).join('')}</div>`;
    if (give.checks.every(Boolean)) body += `<button class="big-cta cta-green" data-give="next"><b>${esc(t('next'))}</b>${ic('arrow')}</button>`;
  }
  if (s === 5) {
    body = `<div class="panel" id="giveMatches"><p class="muted">Checking which ashrams and NGOs need this…</p></div><div id="giveFar"></div><div class="panel"><label for="giveWhere">${esc(t('g5'))}</label><input id="giveWhere" class="input big" value="${esc(currentUser.organization || '')}" placeholder="${esc(t('whereHint'))}" />
      <div class="big-note ${gpsAcc ? 'good' : 'wait'}" style="margin:14px 0 0">${ic('pin')}<span>${esc(t('usingLoc'))}${gpsAcc ? ` (±${Math.round(gpsAcc)} m)` : ''}</span></div></div>
      <button class="big-cta cta-green" data-give="send">${ic('send')}<b>${esc(t('sendFood'))}</b></button>`;
  }
  el.innerHTML = `<div class="dots">${dots}</div>
    <div class="start-head"><h2>${esc(t('g' + s))}</h2><span class="speak" role="button" tabindex="0" data-speak="g${s}" title="Listen">${ic('volume')}</span></div>
    ${body}${s > 1 ? `<button class="big-btn back" data-give="back">${esc(t('back'))}</button>` : ''}`;
  if (s === 5) loadGiveMatches();
}

async function loadGiveMatches() {
  const f = FOODS[give.food];
  const r = await api(`/api/match?${new URLSearchParams({ meals: give.meals, foodType: f[3], lat: ngoLocation.lat, lng: ngoLocation.lng })}`);
  const box = document.getElementById('giveMatches');
  if (!box) return;
  if (!r.ok) { box.innerHTML = ''; return; }
  give.dist = Object.fromEntries(r.data.matches.map((m) => [m.organization.id, { d: Number(m.distanceKm), name: m.organization.name }]));
  const opt = (id, title, sub) => `<label class="match-opt"><input type="radio" name="giveTarget" value="${esc(id)}" ${give.target === id ? 'checked' : ''} /><span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span></label>`;
  box.innerHTML = `<h3 style="margin-bottom:4px">Where can it go?</h3><p class="muted" style="margin-bottom:10px">${esc(r.data.summary)}</p>${r.data.matches.slice(0, 3).map((m) => opt(m.organization.id, m.organization.name, `${m.organization.type} · ${m.distanceKm} km · ${m.takesAll ? 'can take all' : 'can take ' + m.canTakeKg + ' kg'} · ${m.openNow ? 'open now' : 'closed now'}`)).join('')}${opt('', 'Any nearby team', 'Posted for every NGO and volunteer. Best if you are unsure.')}`;
  renderGiveFar();
}
const WVEH = [['Bike', '🏍️', 15], ['Auto', '🛺', 40], ['Car', '🚗', 60], ['Van', '🚐', 150], ['Mini truck', '🚚', 500]];
/** Far from the chosen ashram: big picture buttons to arrange a vehicle, as in a food-order app. */
function renderGiveFar() {
  const box = document.getElementById('giveFar');
  if (!box) return;
  const m = give.target && give.dist[give.target];
  if (!m || m.d <= 10) { give.veh = ''; box.innerHTML = m ? `<div class="panel"><p class="muted">${esc(m.name)} is ${m.d.toFixed(1)} km away. A volunteer can collect it.</p></div>` : ''; return; }
  const kg = give.meals * 0.35, sug = (WVEH.find((v) => v[2] >= kg) || WVEH[4])[0];
  if (!give.veh) give.veh = sug;
  box.innerHTML = `<div class="panel"><h3>🚚 ${esc(m.name)} is ${m.d.toFixed(1)} km away</h3><p class="muted">Too far for a volunteer to carry about ${Math.round(kg)} kg. Please arrange a vehicle.</p><div class="choice-grid">${WVEH.map(([n, em, cap]) => `<button class="choice ${give.veh === n ? 'on' : ''}" data-give="veh" data-v="${n}"><span class="ci">${em}</span><b>${n}</b><small>up to ${cap} kg</small></button>`).join('')}<button class="choice ${give.veh === 'self' ? 'on' : ''}" data-give="veh" data-v="self"><span class="ci">🙋</span><b>I will bring it</b></button></div></div>`;
}
async function sendGive() {
  if (give.sending) return;
  give.sending = true;
  const f = FOODS[give.food];
  const r = await api('/api/listings', { method: 'POST', body: {
    donorName: currentUser.organization || currentUser.name, donorPhone: currentUser.phone || '', foodType: f[3], foodTitle: f[2], quantityMeals: give.meals,
    useBefore: new Date(Date.now() + give.hours * 3600000).toISOString(), safetyChecklistConfirmed: true,
    checklistItems: ['temp_control', 'hygienic_containers', 'no_spoilage', 'allergen_labeled'],
    location: { address: ($('giveWhere') && $('giveWhere').value) || 'My location (GPS)', lat: ngoLocation.lat, lng: ngoLocation.lng },
    ...(give.target ? { targetOrgId: give.target } : {}),
    ...(give.veh ? { transport: give.veh === 'self' ? { mode: 'self' } : { mode: 'vehicle', vehicleType: give.veh } } : {}),
  } });
  give.sending = false;
  if (!r.ok) return showToast((r.data.details || [r.data.error || 'Could not send']).join(', '));
  lastOwnAction = Date.now();
  give.trackId = r.data.listing && r.data.listing.delivery ? r.data.listing.id : '';
  give.done = true; renderGive();
}
function giveClick(a, el) {
  if (a === 'food') { give.food = Number(el.dataset.i); give.step = 2; }
  else if (a === 'meals') { give.meals = Number(el.dataset.v); give.step = 3; }
  else if (a === 'hours') { give.hours = Number(el.dataset.v); give.step = 4; }
  else if (a === 'check') give.checks[Number(el.dataset.i)] = !give.checks[Number(el.dataset.i)];
  else if (a === 'next') give.step = 5;
  else if (a === 'back') give.step = Math.max(1, give.step - 1);
  else if (a === 'again') give = newGive();
  else if (a === 'veh') { give.veh = el.dataset.v; renderGiveFar(); return; }
  else if (a === 'send') return sendGive();
  renderGive();
}

/* ── People asking for food (NGO / volunteer / admin) ── */
function requestCard(r) {
  const nav = `https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}&origin=${ngoLocation.lat},${ngoLocation.lng}`;
  const phone = String(r.phone || '').replace(/[^\d+]/g, '');
  const accepted = r.status === 'accepted';
  const act = accepted ? `<button class="big-btn done" data-help="${esc(r.id)}">${ic('check')}${esc(t('iHelped'))}</button>` : `<button class="big-btn go" data-accept="${esc(r.id)}">${esc(t('accept'))}</button>`;
  return `<div class="need-card"><div class="need-emo">${ic('users')}</div>
    <div class="need-main"><h3>${esc(r.people)} ${esc(r.people === 1 ? t('person') : t('people'))}</h3><div class="need-meta"><span class="pill">${ic('pin')}${esc(r.distanceKm.toFixed(2))} ${esc(t('km'))}</span><span class="pill">${ic('clock')}${esc(timeAgo(r.createdAt))}</span>${phone ? `<span class="pill">${ic('phone')}${esc(r.phone)}</span>` : ''}${accepted ? `<span class="badge badge-claimed">${esc(r.acceptedBy ? r.acceptedBy.name : '')}</span>` : '<span class="badge badge-posted">Open</span>'}</div></div>
    <div class="need-actions"><a class="big-btn call" target="_blank" rel="noopener" href="${nav}">${ic('navigation')}${esc(t('directions'))}</a>${phone ? `<a class="big-btn call" href="tel:${esc(phone)}">${ic('phone')}${esc(t('call'))}</a>` : ''}${act}</div></div>`;
}
/** The admin keeps the record of every request; donors, NGOs and volunteers are the ones who answer. */
async function loadRequestRecords() {
  const r = await api('/api/admin/records');
  if (!r.ok) return;
  $('requestsList').innerHTML = r.data.requests.map((q) => `<div class="need-card"><div class="need-emo">${ic('users')}</div>
    <div class="need-main"><h3>${esc(q.recordNo)} · ${esc(q.name || 'No name')} · ${esc(q.people)} ${esc(q.people === 1 ? t('person') : t('people'))}</h3>
      <div class="need-sub">${q.askedFor ? `Asked for ${esc(q.askedFor)}` : 'Asked for any food'}${q.address ? ` · ${esc(q.address)}` : ''}${q.note ? ` · ${esc(q.note)}` : ''}</div>
      <div class="need-meta"><span class="pill">${ic('clock')}${esc(new Date(q.createdAt).toLocaleString())}</span>${q.phone ? `<span class="pill">${ic('phone')}${esc(q.phone)}</span>` : ''}<span class="pill"><b>${esc(q.status)}</b></span>${q.sentBy || q.acceptedBy ? `<span class="pill">${esc(q.sentBy || q.acceptedBy)}</span>` : ''}${q.liveLocation ? `<span class="pill">${ic('pin')}${esc(q.liveLocation)}</span>` : ''}</div></div></div>`).join('') || `<div class="big-note wait">${esc(t('noReq'))}</div>`;
}
async function loadRequests() {
  // whoever posted a food can accept requests for it; the admin otherwise only keeps the records
  if (currentUser && currentUser.role === 'admin') { showFoodAsks(); return loadRequestRecords(); }
  showFoodAsks();
  const r = await api(`/api/requests?${locQuery()}`);
  if (!r.ok) return;
  $('requestsList').innerHTML = r.data.requests.map(requestCard).join('') || `<div class="big-note wait">${esc(t('noReq'))}</div>`;
}
/** Requests for one particular food (the donor's own, or any for NGOs and volunteers), with Accept and send. */
function showFoodAsks(box = $('foodAsks')) {
  if (!box || !window.CFFood) return;
  if (box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  if (box.querySelector('[data-way].on')) return; // do not wipe a choice being made
  const list = window.CFFood.waiting();
  const mineToSend = window.CFFood.sending().map((s) => `<div class="fr-card"><div class="fr-state s-accepted">✅ Accepted</div><b>🙋 ${esc(s.name)}</b><span>${esc(s.food)}</span><a class="fr-btn" href="${esc(s.url)}">🗺️ Start or follow the delivery</a></div>`).join('');
  const html = list.map(window.CFFood.incomingCard).join('') + mineToSend;
  box.innerHTML = html ? `<div class="food-asks">${html}</div>` : '';
}
/** The donor's dashboard starts with the people who are asking for their food. */
function showDashboardAsks() {
  const body = $('dashboardBody');
  if (!body || !window.CFFood || !currentUser) return;
  let panel = document.getElementById('dashAsks');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'dashAsks'; panel.className = 'panel dash-asks';
    panel.innerHTML = '<div class="panel-head"><div><h2>🔔 Requests for your food</h2><p class="muted">Accept and choose how to send it. New requests appear by themselves.</p></div></div><div></div>';
    body.prepend(panel);
  }
  showFoodAsks(panel.lastElementChild);
  if (!panel.lastElementChild.innerHTML) panel.lastElementChild.innerHTML = '<div class="big-note wait">Nobody is waiting for your food right now.</div>';
}
document.addEventListener('cffood:update', () => {
  if (!currentUser) return;
  if (currentRoute() === 'requests') showFoodAsks();
  if (currentRoute() === 'dashboard' && (currentUser.role === 'donor' || document.getElementById('dashAsks'))) showDashboardAsks();
});
async function loadNeedsPanel() {
  const r = await api(`/api/requests?${locQuery()}`);
  const body = $('dashboardBody');
  const old = document.getElementById('needsPanel'); if (old) old.remove();
  if (!r.ok || !body || !r.data.requests.length) return;
  const div = document.createElement('div');
  div.id = 'needsPanel'; div.className = 'panel needs-panel';
  div.innerHTML = `<div class="panel-head"><div><h2>${esc(r.data.peopleWaiting)} ${esc(t('peopleWaiting'))}</h2><p class="muted">${esc(t('reqTitle'))}</p></div><button class="btn btn-primary btn-sm" data-go="requests">${esc(t('seeThem'))}</button></div><div class="need-list">${r.data.requests.slice(0, 3).map(requestCard).join('')}</div>`;
  body.appendChild(div);
}

/* ── events ── */
document.addEventListener('click', (e) => {
  const sp = e.target.closest('[data-speak],[data-speak-text]');
  if (sp) { e.preventDefault(); e.stopPropagation(); speak(sp.dataset.speakText || t(sp.dataset.speak)); return; }
  const tile = e.target.closest('[data-tile]');
  if (tile) {
    const kind = tile.dataset.tile;
    if (kind === 'need') go('need');
    else if (kind === 'give') {
      if (currentUser && ['donor', 'admin'].includes(currentUser.role)) go('give');
      else { afterLogin = 'give'; showToast(t('signFirst')); openAuth('signin', 'donor'); }
    } else if (kind === 'help') {
      if (currentUser && ['ngo', 'volunteer', 'admin'].includes(currentUser.role)) go('dashboard');
      else { afterLogin = 'dashboard'; openAuth('signin', 'volunteer'); }
    }
    return;
  }
  const g = e.target.closest('[data-give]'); if (g) return giveClick(g.dataset.give, g);
  if (e.target.closest('[data-ask]')) return openReq();
  const pn = e.target.closest('#reqPeople .num-btn');
  if (pn) { reqPeople = Number(pn.dataset.people); document.querySelectorAll('#reqPeople .num-btn').forEach((b) => b.classList.toggle('active', b === pn)); return; }
  const ac = e.target.closest('[data-accept]');
  if (ac) { api(`/api/requests/${encodeURIComponent(ac.dataset.accept)}/accept`, { method: 'POST', body: {} }).then((r) => { showToast(r.ok ? 'You accepted this request. Please head over.' : (r.data.error || 'Failed')); refreshCurrent(); }); return; }
  const cr = e.target.closest('[data-cancel-req]');
  if (cr) {
    confirmDialog({ title: t('cancelReq') + '?', message: 'Nobody will be sent to help you if you cancel. You can always ask again.', confirmText: t('cancelReq'), cancelText: 'Keep request', danger: true }).then((ok) => {
      if (!ok) return;
      api(`/api/requests/${encodeURIComponent(cr.dataset.cancelReq)}/cancel`, { method: 'POST', body: {} }).then((r) => { showToast(r.ok ? t('cancelled') : (r.data.error || 'Failed')); refreshCurrent(); });
    });
    return;
  }
  if (e.target.closest('[data-dismiss-req]')) { try { localStorage.removeItem('cf_req'); } catch (err) { /* ignore */ } go('start'); updateAuthUI(); return; }
  if (e.target.closest('#reqSend')) return sendReq();
  if (e.target.closest('[data-loc]')) { gpsBlocked = false; startLiveGps(); return; }
  const lc = e.target.closest('[data-lang]'); if (lc) return setLang(lc.dataset.lang);
  const hp = e.target.closest('[data-help]');
  if (hp) {
    api(`/api/requests/${encodeURIComponent(hp.dataset.help)}/help`, { method: 'POST', body: {} }).then((r) => { showToast(r.ok ? 'Marked as helped. Thank you.' : (r.data.error || 'Failed')); refreshCurrent(); });
  }
}, true);

document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"].speak')) { e.preventDefault(); e.target.click(); }
});

document.addEventListener('DOMContentLoaded', () => {
  $('closeReqBtn').innerHTML = ic('x');
  $('easyBtn').innerHTML = ic('type');
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ic(el.dataset.icon); });
  $('closeReqBtn').addEventListener('click', () => $('reqModal').classList.remove('active'));
  $('langSelect').addEventListener('change', (e) => setLang(e.target.value));
  $('easyBtn').addEventListener('click', () => setEasy(!document.body.classList.contains('easy')));
  let easy = false; // larger text is opt-in and remembered
  try { const saved = localStorage.getItem('cf_easy'); if (saved !== null) easy = saved === '1'; } catch (e) { /* ignore */ }
  setEasy(easy);
  applyLang();
  setInterval(tickExp2, 30000);
});

document.addEventListener('change', (ev) => { if (ev.target.name === 'giveTarget') { give.target = ev.target.value; give.veh = ''; renderGiveFar(); } });
