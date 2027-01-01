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
      title: "උපායමාර්ගික සැලසුම",
      prompt: "ශ්‍රී ලංකාවේ ඩිජිටල් ආර්ථිකය වර්ධනය කිරීමට AI තාක්ෂණය යොදාගත හැකි ප්‍රායෝගික යෝජනා 5ක් ඉහළ නිලධාරීන් සඳහා කෙටියෙන් සකසන්න.",
      mode: "ideas",
      kind: "chat",
    },
    {
      title: "නිල ලිපි සහ වාර්තා",
      prompt: "නව AI ව්‍යාපෘතියක් ඉහළ කළමනාකාරිත්වයට හඳුන්වා දෙන වෘත්තීයමය සිංහල ලිපියක් කෙටුම්පත් කරන්න.",
      mode: "writing",
      kind: "chat",
    },
    {
      title: "Coding සහ තාක්ෂණය",
      prompt: "Python වලින් ස්වයංක්‍රීය දත්ත විශ්ලේෂණ සහ වාර්තා සෑදීමේ ආකාරය පැහැදිලි උදාහරණයක් සමඟ පෙන්වන්න.",
      mode: "coding",
      kind: "chat",
    },
    {
      title: "නිර්මාණාත්මක Vector Art",
      prompt: "Modern minimalist Sri Lankan lotus emblem on dark obsidian glass, clean geometric vector logo",
      mode: "chat",
      kind: "image",
    },
  ],
  en: [
    {
      title: "Executive Briefing",
      prompt: "Draft a concise 5-point strategic brief on how bilingual AI assistants can accelerate digital transformation across Sri Lanka.",
      mode: "ideas",
      kind: "chat",
    },
    {
      title: "Official Communication",
      prompt: "Write a polished executive email introducing our new AI workspace to senior leadership and requesting a live pilot review.",
      mode: "writing",
      kind: "chat",
    },
    {
      title: "Technical Architecture",
      prompt: "Show a clean Python example for automating structured report generation with clear error handling.",
      mode: "coding",
      kind: "chat",
    },
    {
      title: "Vector Brand Artwork",
      prompt: "Modern minimalist Sri Lankan lotus emblem on dark obsidian glass, clean geometric vector logo",
      mode: "chat",
      kind: "image",
    },
  ],
};

export const LANGUAGE_SAMPLES = [
  {
    id: "si",
    label: "සිංහල",
    modeNote: "Native Sinhala responses",
    userPrompt: "සිංහල අලුත් අවුරුද්දේ වැදගත්කම කෙටියෙන් කියන්න.",
    assistantReply:
      "සිංහල හා දෙමළ අලුත් අවුරුද්ද යනු සූර්යයා මීන රාශියෙන් මේෂ රාශියට සංක්‍රමණය වීම සමරන ජාතික උත්සවයයි. එය පවුල් සබඳතා ශක්තිමත් කිරීමට, නව බලාපොරොත්තු ඇති කර ගැනීමට සහ කෘෂිකාර්මික සම්ප්‍රදායන්ට ගරු කිරීමට වැදගත් වේ.",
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
      a: "ඔව්. Google හෝ Email ගිණුමකින් පිවිසීමෙන් පසු සිංහල සහ English වලින් Chat, Coding, Voice, Photo පරීක්ෂාව සහ Free Vector Art භාවිත කරන්න පුළුවන්.",
    },
    {
      q: "English අකුරු වලින් සිංහල ටයිප් කළොත් තේරෙනවද?",
      a: "ඔව්. ඔබ 'oyata kohomada?' හෝ 'mata udawwak karanna' වගේ English අකුරු වලින් සිංහල ලිව්වත් JARVIS ස්වයංක්‍රීයව තේරුම් අරන් ස්වාභාවික සිංහලෙන් පිළිතුරු දෙයි.",
    },
    {
      q: "Android දුරකථනයට හෝ Windows පරිගණකයට Install කරන්න පුළුවන්ද?",
      a: "ඔව්. JARVIS AI සම්පූර්ණ PWA (Progressive Web App) එකක් නිසා Chrome හෝ Edge වලින් Install බොත්තම ඔබලා Home Screen එකට හෝ Start Menu එකට වෙනම App එකක් විදිහට Install කරගන්න පුළුවන්. iPhone/iPad වල Safari Share → Add to Home Screen භාවිත කරන්න.",
    },
    {
      q: "මගේ chat history සහ memory සුරැකෙන්නේ කොහෙද?",
      a: "ඔබේ කතාබහ ඔබේම browser එකේ ආරක්ෂිතව සුරැකෙන අතර, ඔබේ මතකය (memory) සහ ක්‍රීඩා දත්ත ඔබේම පුද්ගලික ගිණුම හරහා Cloud Sync වේ. Settings පිටුවෙන් JSON backup ලෙස export/import කරගන්නත් පුළුවන්.",
    },
    {
      q: "JARVIS Games සහ Storm Blade 3D එක කොහොමද වැඩ කරන්නේ?",
      a: "JARVIS Games හි original ක්‍රීඩා 6ක් තියෙනවා — විශේෂයෙන් Storm Blade: 3D Arena එකේ 100% original 3D fighters 9 දෙනෙක් (KAZE, GIN, KOHAKU, AETHER, HAYATE, HANA, KURO, ENMA, MIZU) සමඟ Best-of-3 සටන්, Substitution සහ Rank/XP තියෙනවා.",
    },
    {
      q: "JARVIS AI නිර්මාණය කළේ කවුද?",
      a: "JARVIS AI යනු ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කළ ස්වාධීන AI සහායක ව්‍යාපෘතියකි. මෙය තෙවන පාර්ශ්වීය AI models වල හිමිකාරිත්වය ප්‍රකාශ නොකරයි.",
    },
  ],
  en: [
    {
      q: "Is JARVIS AI free to use?",
      a: "Yes. Sign in with Google or email to access bilingual chat, coding help, voice tools, photo analysis, and Vector Art Studio. Fair-use limits apply to keep the service fast for everyone.",
    },
    {
      q: "Does JARVIS understand Romanized Sinhala typed with English letters?",
      a: "Yes. Even though the interface keeps only Sinhala and English options, JARVIS automatically understands Romanized Sinhala phrases like 'oyata kohomada?' or 'mata udawwak karanna' and replies naturally.",
    },
    {
      q: "Can I install JARVIS AI on Android, Windows, or iPhone?",
      a: "Yes. JARVIS AI is an installable Progressive Web App (PWA). On Android and Windows (Chrome or Edge), click Install to launch it as a standalone app. On iPhone or iPad, tap Share → Add to Home Screen in Safari.",
    },
    {
      q: "Where is my chat history and memory stored?",
      a: "Conversations stay privately on your device, while your personal memory and game progress securely sync to your own verified account. You can export or import JSON backups anytime from Settings.",
    },
    {
      q: "What games are included in JARVIS Games?",
      a: "JARVIS Games features 6 original browser games, headlined by Storm Blade: 3D Arena with 9 original cel-shaded 3D fighters, Best-of-3 battles, Substitution teleports, and Local Rank/XP stored privately on your device.",
    },
    {
      q: "Who built JARVIS AI?",
      a: "JARVIS AI is an independent project created by Pulaja Kahandawala in Sri Lanka. It does not claim ownership of third-party AI models.",
    },
  ],
};
