import type { Locale } from "@/lib/i18n/types";
import { translations } from "@/lib/i18n/translations";

export function speakTicket(
  code: string,
  categoryLabel: string,
  locale: Locale = "ru",
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const template = translations[locale].speechCall;
  const text = template
    .replace("{code}", code.toUpperCase())
    .replace("{department}", categoryLabel);

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale === "kk" ? "kk-KZ" : "ru-RU";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}
