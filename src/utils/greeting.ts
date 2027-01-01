import { useEffect, useState } from "react";

export type TimePeriod = "morning" | "afternoon" | "evening" | "night";

export function getTimePeriod(date: Date = new Date()): TimePeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export function getTimeGreetingParts(
  isSi: boolean,
  name = "",
  date: Date = new Date()
): {
  period: TimePeriod;
  salutation: string;
  heading: string;
  subtitle: string;
} {
  const period = getTimePeriod(date);
  const cleanName = name.trim();

  if (isSi) {
    const salMap: Record<TimePeriod, string> = {
      morning: "සුබ උදෑසනක්",
      afternoon: "සුබ දහවලක්",
      evening: "සුබ සන්ධ්‍යාවක්",
      night: "සුබ රාත්‍රියක්",
    };
    const subMap: Record<TimePeriod, string> = {
      morning: "අද දවස සාර්ථකව අරඹමු.",
      afternoon: "දහවලේ වැඩකටයුතු පහසු කරගමු.",
      evening: "සන්ධ්‍යාවේ ඔබට කෙසේද උදව් කළ හැක්කේ?",
      night: "රාත්‍රියේ වැඩක්ද? මම උදව් කරන්නම්.",
    };
    const salutation = salMap[period];
    return {
      period,
      salutation,
      heading: cleanName ? `${salutation}, ${cleanName}!` : `${salutation}! මම JARVIS AI`,
      subtitle: subMap[period],
    };
  }

  const salMap: Record<TimePeriod, string> = {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    night: "Good night",
  };
  const subMap: Record<TimePeriod, string> = {
    morning: "Ready to start your day sharp.",
    afternoon: "How can I move your afternoon forward?",
    evening: "Wrapping up or planning ahead?",
    night: "Working late? I am right here to help.",
  };
  const salutation = salMap[period];
  return {
    period,
    salutation,
    heading: cleanName ? `${salutation}, ${cleanName}` : `${salutation}. How can I help?`,
    subtitle: subMap[period],
  };
}

export function useCurrentTime(intervalMs = 60_000): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
