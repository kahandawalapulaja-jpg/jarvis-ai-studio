import type { ChatMode, UiLang } from "./types.ts";

export const MODE_LABELS: Record<
  UiLang,
  Record<ChatMode, { label: string; description: string }>
> = {
  si: {
    chat: {
      label: "සාමාන්‍ය කතාබහ",
      description: "දෛනික ප්‍රශ්න සහ සරල පිළිතුරු",
    },
    coding: {
      label: "Coding",
      description: "කේත ලියන්න, නිවැරදි කරන්න සහ ඉගෙනගන්න",
    },
    study: {
      label: "පාඩම්",
      description: "පියවරෙන් පියවර සරල පැහැදිලි කිරීම්",
    },
    writing: {
      label: "ලිවීම",
      description: "ලිපි, emails සහ පරිවර්තන",
    },
    ideas: {
      label: "අදහස්",
      description: "ව්‍යාපෘති සහ නිර්මාණාත්මක සැලසුම්",
    },
  },
  en: {
    chat: {
      label: "General Chat",
      description: "Everyday questions and clear answers",
    },
    coding: {
      label: "Coding",
      description: "Build, debug, and learn step by step",
    },
    study: {
      label: "Study",
      description: "Structured explanations with examples",
    },
    writing: {
      label: "Writing",
      description: "Draft, edit, and translate clearly",
    },
    ideas: {
      label: "Ideas",
      description: "Practical plans and creative direction",
    },
  },
};

export interface StarterPrompt {
  title: string;
  prompt: string;
  mode: ChatMode;
  kind: "chat" | "image";
}

export const STARTER_PROMPTS: Record<UiLang, StarterPrompt[]> = {
  si: [
    {
      title: "පාඩමක් සරලව",
      prompt: "Photosynthesis ක්‍රියාවලිය O/L ශිෂ්‍යයෙක්ට තේරෙන විදිහට සරලව කියලා දෙන්න.",
      mode: "study",
      kind: "chat",
    },
    {
      title: "Coding ආරම්භය",
      prompt: "Python වලින් සරල To-Do List app එකක් පියවරෙන් පියවර හදන විදිහ පෙන්වන්න.",
      mode: "coding",
      kind: "chat",
    },
    {
      title: "ව්‍යාපෘති අදහස්",
      prompt: "ශ්‍රී ලංකාවේ තරුණ ව්‍යවසායකයෙකුට අඩු වියදමකින් පටන් ගන්න පුළුවන් online ව්‍යාපාර අදහස් 5ක් දෙන්න.",
      mode: "ideas",
      kind: "chat",
    },
    {
      title: "AI රූපයක්",
      prompt: "Golden hour sunrise over Nine Arch Bridge in Ella, Sri Lanka, misty hills, editorial travel photography",
      mode: "chat",
      kind: "image",
    },
  ],
  en: [
    {
      title: "Learn a topic",
      prompt: "Explain how photosynthesis works in simple steps suitable for a high school student.",
      mode: "study",
      kind: "chat",
    },
    {
      title: "Build with code",
      prompt: "Show me step by step how to build a simple To-Do list CLI app in Python.",
      mode: "coding",
      kind: "chat",
    },
    {
      title: "Business ideas",
      prompt: "Suggest 5 practical low-budget online business ideas tailored for creators in Sri Lanka.",
      mode: "ideas",
      kind: "chat",
    },
    {
      title: "Create an image",
      prompt: "Golden hour sunrise over Nine Arch Bridge in Ella, Sri Lanka, misty hills, editorial travel photography",
      mode: "chat",
      kind: "image",
    },
  ],
};

export const LANGUAGE_SAMPLES = [
  {
    id: "si",
    label: "සිංහල",
    modeNote: "Native Sinhala script",
    userPrompt: "සිංහල අලුත් අවුරුද්දේ වැදගත්කම කෙටියෙන් කියන්න.",
    assistantReply:
      "සිංහල හා දෙමළ අලුත් අවුරුද්ද යනු සූර්යයා මීන රාශියෙන් මේෂ රාශියට සංක්‍රමණය වීම සමරන ජාතික උත්සවයයි. එය පවුල් සබඳතා ශක්තිමත් කිරීමට, නව බලාපොරොත්තු ඇති කර ගැනීමට සහ කෘෂිකාර්මික සම්ප්‍රදායන්ට ගරු කිරීමට වැදගත් වේ.",
  },
  {
    id: "singlish",
    label: "Singlish",
    modeNote: "Latin letters, Sinhala reply",
    userPrompt: "mata python igena ganna hoda plan ekak hadanna puluwanda?",
    assistantReply:
      "ඇත්තටම පුළුවන්! සති 4ක සරල සැලැස්මක් මෙහෙමයි:\n\n1. පළමු සතිය — Variables, Data Types සහ Conditions.\n2. දෙවන සතිය — Loops සහ Functions.\n3. තුන්වන සතිය — Lists, Dictionaries සහ Files.\n4. හතරවන සතිය — කුඩා ප්‍රායෝගික ව්‍යාපෘතියක් (Calculator හෝ Quiz app එකක්).",
  },
  {
    id: "en",
    label: "English",
    modeNote: "Clear, direct English",
    userPrompt: "Draft a concise welcome message for customers visiting my small online store.",
    assistantReply:
      "Welcome! We're glad you're here. Browse our latest collection, and reach out anytime if you need help choosing the right item or checking delivery times.",
  },
] as const;

export const FAQ_ITEMS: Record<UiLang, Array<{ q: string; a: string }>> = {
  si: [
    {
      q: "JARVIS AI නොමිලේ භාවිත කරන්න පුළුවන්ද?",
      a: "ඔව්. කිසිම account එකක් හෝ password එකක් නැතිව ඕනෑම කෙනෙකුට සාමාන්‍ය Chat, Sinhala/Singlish, Coding, Voice සහ Photo පරීක්ෂාව භාවිත කරන්න පුළුවන්. සාධාරණ භාවිතය සඳහා chat වලට විනාඩියකට 12ක් (දිනකට 150ක්) සහ රූප සෑදීමට දිනකට 5ක් ලෙස සීමාවන් තිබේ.",
    },
    {
      q: "Singlish වලින් ලිව්වොත් සිංහලෙන් පිළිතුරු ලැබෙනවද?",
      a: "ඔව්. JARVIS AI ඔයාගේ පණිවිඩය සිංහල, Singlish හෝ English කියලා හඳුනාගෙන ස්වාභාවික ශ්‍රී ලාංකික සිංහලෙන් (හෝ English වලින්) පිළිතුරු දෙයි.",
    },
    {
      q: "මගේ chat history එක සුරැකෙන්නේ කොහෙද?",
      a: "ඔයාගේ නම, මතකය (memory) සහ සියලුම කතාබහ සුරැකෙන්නේ ඔයාගේ browser එකේ local storage එකේ පමණයි. ඒවා server database එකක තැන්පත් වන්නේ නැහැ. Settings පිටුවෙන් JSON backup ලෙස export/import කරගන්නත් පුළුවන්.",
    },
    {
      q: "Web Search සහ රූප සෑදීම වැඩ කරන්නේ කොහොමද?",
      a: "Chat එකේ Web Search toggle එක on කළ විට Google Search grounding මගින් අලුත් තොරතුරු සහ මූලාශ්‍ර සබැඳි සමඟ පිළිතුරු ලබා ගත හැක (API plan එකේ quota තිබේ නම්). Image Studio එකෙන් රූප සෑදීමට billing සක්‍රීය Gemini API key එකක් අවශ්‍ය වේ.",
    },
    {
      q: "JARVIS AI නිර්මාණය කළේ කවුද?",
      a: "JARVIS AI යනු ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කළ ස්වාධීන AI සහායක ව්‍යාපෘතියකි. මෙය තෙවන පාර්ශ්වීය AI models වල හිමිකාරිත්වය ප්‍රකාශ නොකරයි.",
    },
  ],
  en: [
    {
      q: "Is JARVIS AI free to use?",
      a: "Yes. Visitors can start chatting immediately with no account or password required. Fair-use limits apply per IP: 12 chat requests per minute (150/day) and 5 image requests per day.",
    },
    {
      q: "How does Singlish support work?",
      a: "Write Sinhala using regular English letters (like 'mata coding igena ganna ona'). JARVIS automatically detects Singlish and replies in natural Sri Lankan Sinhala script.",
    },
    {
      q: "Where is my chat history stored?",
      a: "Your name, optional memory notes, and all conversations stay strictly in your own browser's local storage. They are not saved in a shared server database.",
    },
    {
      q: "Can JARVIS AI search the live web and create images?",
      a: "Yes. Toggle Web Search inside the chat composer to ground answers with clickable source links, or switch to Image Studio to create downloadable images from text prompts.",
    },
    {
      q: "Who built JARVIS AI?",
      a: "JARVIS AI is an independent project created by Pulaja Kahandawala in Sri Lanka. It does not claim ownership of third-party AI models.",
    },
  ],
};
