// ---------------------------------------------------------------------------
// Story Recall — original stories, written for this project.
// ---------------------------------------------------------------------------
// Three short, culturally familiar stories (tea garden, Bihu, a family
// visit). Each story is 3–4 short sentences, then 3 multiple-choice
// recall questions. The same story exists in English, Hindi and
// Assamese — the translations are simple, original sentences written
// for this app, not copied from any other project. No timer, no
// clinical wording: this is a listening-and-remembering game.
// ---------------------------------------------------------------------------
import type { Lang } from './types';

export interface StoryQuestion {
  question: string;
  options: string[];
  answerIndex: number;
}

export interface Story {
  id: string;
  title: string;
  sentences: string[];
  questions: StoryQuestion[];
}

export const STORIES: Record<Lang, Story[]> = {
  en: [
    {
      id: 'tea-garden',
      title: 'A Morning in the Tea Garden',
      sentences: [
        'Meena wakes up early in the morning.',
        'She walks with her mother to the tea garden near their home.',
        'They pick soft green tea leaves and put them in a big basket.',
        'At home, Meena drinks a hot cup of tea with her mother.',
      ],
      questions: [
        { question: 'Who walks with Meena to the tea garden?', options: ['Her mother', 'Her brother', 'Her friend'], answerIndex: 0 },
        { question: 'What do they pick in the tea garden?', options: ['Mangoes', 'Soft green tea leaves', 'Flowers'], answerIndex: 1 },
        { question: 'What does Meena drink at home?', options: ['Cold water', 'A hot cup of tea', 'Milk'], answerIndex: 1 },
      ],
    },
    {
      id: 'bihu',
      title: 'Getting Ready for Bihu',
      sentences: [
        'Tomorrow is Bihu, the big festival of Assam.',
        'The family cleans the house and hangs a new gamusa by the door.',
        'Meena helps her grandmother make sweet pitha in the kitchen.',
        'In the evening, everyone wears new clothes and dances to the pepa.',
      ],
      questions: [
        { question: 'Which festival is tomorrow?', options: ['Diwali', 'Bihu', 'Holi'], answerIndex: 1 },
        { question: 'What does the family hang by the door?', options: ['A new gamusa', 'A flower', 'A lamp'], answerIndex: 0 },
        { question: 'What does Meena make with her grandmother?', options: ['Sweet pitha', 'Rice', 'Tea'], answerIndex: 0 },
      ],
    },
    {
      id: 'family-visit',
      title: 'A Visit from Guwahati',
      sentences: [
        'On Sunday, Meena’s grandson Raju comes from Guwahati.',
        'He brings sweet mangoes and a photo of the whole family.',
        'They sit together and look at old photos of the village.',
        'Then they eat lunch together — rice, fish and vegetables.',
      ],
      questions: [
        { question: 'Where does Raju come from?', options: ['Guwahati', 'Delhi', 'Kolkata'], answerIndex: 0 },
        { question: 'What does Raju bring?', options: ['Sweet mangoes and a photo', 'A bicycle', 'A radio'], answerIndex: 0 },
        { question: 'What do they eat for lunch?', options: ['Bread and butter', 'Rice, fish and vegetables', 'Only fruit'], answerIndex: 1 },
      ],
    },
  ],
  hi: [
    {
      id: 'tea-garden',
      title: 'चाय बागान में एक सुबह',
      sentences: [
        'मीना सुबह जल्दी उठती है।',
        'वह अपनी माँ के साथ घर के पास चाय बागान जाती है।',
        'वे नरम हरी चाय की पत्तियाँ तोड़कर बड़ी टोकरी में रखती हैं।',
        'घर पर मीना अपनी माँ के साथ गरम चाय पीती है।',
      ],
      questions: [
        { question: 'मीना के साथ चाय बागान कौन जाता है?', options: ['उसकी माँ', 'उसका भाई', 'उसकी सहेली'], answerIndex: 0 },
        { question: 'वे चाय बागान में क्या तोड़ती हैं?', options: ['आम', 'नरम हरी चाय की पत्तियाँ', 'फूल'], answerIndex: 1 },
        { question: 'मीना घर पर क्या पीती है?', options: ['ठंडा पानी', 'गरम चाय', 'दूध'], answerIndex: 1 },
      ],
    },
    {
      id: 'bihu',
      title: 'बिहू की तैयारी',
      sentences: [
        'कल बिहू है, असम का बड़ा त्योहार।',
        'परिवार घर साफ करता है और दरवाज़े पर नया गमछा टाँगता है।',
        'मीना रसोई में अपनी दादी के साथ मीठा पीठा बनाती है।',
        'शाम को सब नए कपड़े पहनते हैं और पेंपा की धुन पर नाचते हैं।',
      ],
      questions: [
        { question: 'कल कौन-सा त्योहार है?', options: ['दिवाली', 'बिहू', 'होली'], answerIndex: 1 },
        { question: 'परिवार दरवाज़े पर क्या टाँगता है?', options: ['नया गमछा', 'फूल', 'दीया'], answerIndex: 0 },
        { question: 'मीना दादी के साथ क्या बनाती है?', options: ['मीठा पीठा', 'चावल', 'चाय'], answerIndex: 0 },
      ],
    },
    {
      id: 'family-visit',
      title: 'गुवाहाटी से मुलाकात',
      sentences: [
        'रविवार को मीना का पोता राजू गुवाहाटी से आता है।',
        'वह मीठे आम और पूरे परिवार की फोटो लाता है।',
        'वे साथ बैठकर गाँव की पुरानी फोटो देखते हैं।',
        'फिर वे साथ दोपहर का खाना खाते हैं — चावल, मछली और सब्जियाँ।',
      ],
      questions: [
        { question: 'राजू कहाँ से आता है?', options: ['गुवाहाटी', 'दिल्ली', 'कोलकाता'], answerIndex: 0 },
        { question: 'राजू क्या लाता है?', options: ['मीठे आम और फोटो', 'साइकिल', 'रेडियो'], answerIndex: 0 },
        { question: 'वे दोपहर के खाने में क्या खाते हैं?', options: ['रोटी और मक्खन', 'चावल, मछली और सब्जियाँ', 'सिर्फ फल'], answerIndex: 1 },
      ],
    },
  ],
  as: [
    {
      id: 'tea-garden',
      title: 'চাহ বাগিচাত এটা পুৱা',
      sentences: [
        'মীনা পুৱা সোনকালে উঠে।',
        'তাই মাকৰ সৈতে ঘৰৰ ওচৰৰ চাহ বাগিচালৈ যায়।',
        'সিহঁতে কোমল সেউজীয়া চাহপাত ছিঙি ডাঙৰ টুকুৰীত ভৰায়।',
        'ঘৰত মীনাই মাকৰ সৈতে গৰম চাহ খায়।',
      ],
      questions: [
        { question: 'মীনাৰ সৈতে চাহ বাগিচালৈ কোন যায়?', options: ['তাইৰ মা', 'তাইৰ ভাই', 'তাইৰ বান্ধৱী'], answerIndex: 0 },
        { question: 'সিহঁতে চাহ বাগিচাত কি ছিঙে?', options: ['আম', 'কোমল সেউজীয়া চাহপাত', 'ফুল'], answerIndex: 1 },
        { question: 'মীনাই ঘৰত কি খায়?', options: ['ঠাণ্ডা পানী', 'গৰম চাহ', 'গাখীৰ'], answerIndex: 1 },
      ],
    },
    {
      id: 'bihu',
      title: 'বিহুৰ প্ৰস্তুতি',
      sentences: [
        'কাইলৈ বিহু, অসমৰ ডাঙৰ উৎসৱ।',
        'পৰিয়ালটোৱে ঘৰ চাফা কৰে আৰু দুৱাৰত নতুন গামোচা ওলোমায়।',
        'মীনাই ৰান্ধনীঘৰত আইতাৰ সৈতে মিঠা পিঠা বনায়।',
        'সন্ধিয়া সকলোৱে নতুন কাপোৰ পিন্ধে আৰু পেঁপাৰ সুৰত নাচে।',
      ],
      questions: [
        { question: 'কাইলৈ কোনটো উৎসৱ?', options: ['দীপাৱলী', 'বিহু', 'হোলী'], answerIndex: 1 },
        { question: 'পৰিয়ালে দুৱাৰত কি ওলোমায়?', options: ['নতুন গামোচা', 'ফুল', 'চাকি'], answerIndex: 0 },
        { question: 'মীনাই আইতাৰ সৈতে কি বনায়?', options: ['মিঠা পিঠা', 'ভাত', 'চাহ'], answerIndex: 0 },
      ],
    },
    {
      id: 'family-visit',
      title: 'গুৱাহাটীৰ পৰা আহিল',
      sentences: [
        'দেওবাৰে মীনাৰ নাতি ৰাজু গুৱাহাটীৰ পৰা আহে।',
        'সি মিঠা আম আৰু গোটেই পৰিয়ালৰ ফটো আনে।',
        'সিহঁতে একেলগে বহি গাঁৱৰ পুৰণি ফটো চায়।',
        'তাৰ পিছত সিহঁতে একেলগে দুপৰীয়াৰ আহাৰ খায় — ভাত, মাছ আৰু শাক-পাচলি।',
      ],
      questions: [
        { question: 'ৰাজু ক’ৰ পৰা আহে?', options: ['গুৱাহাটী', 'দিল্লী', 'কলকতা'], answerIndex: 0 },
        { question: 'ৰাজুৱে কি আনে?', options: ['মিঠা আম আৰু ফটো', 'চাইকেল', 'ৰেডিঅ’'], answerIndex: 0 },
        { question: 'সিহঁতে দুপৰীয়া কি খায়?', options: ['ৰুটি আৰু মাখন', 'ভাত, মাছ আৰু শাক-পাচলি', 'কেৱল ফল'], answerIndex: 1 },
      ],
    },
  ],
};

/** Stories for a language, in a fixed order. Same ids in every language. */
export function storiesFor(lang: Lang): Story[] {
  return STORIES[lang] ?? STORIES.en;
}
