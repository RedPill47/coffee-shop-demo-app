import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/hooks/useI18n";
import { type Language } from "@/i18n/translations";
import { Languages } from "lucide-react";

const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
};

const LANGUAGE_FLAGS: Record<Language, string> = {
  en: "🇬🇧",
  es: "🇪🇸",
  fr: "🇫🇷",
  de: "🇩🇪",
};

export function LanguageSelector() {
  const { language, setLanguage } = useI18n();

  return (
    <div className="flex items-center gap-2">
      <Languages className="h-4 w-4 text-muted-foreground" />
      <Select value={language} onValueChange={(value) => setLanguage(value as Language)}>
        <SelectTrigger className="w-[140px]">
          <SelectValue>
            <span className="flex items-center gap-2">
              <span>{LANGUAGE_FLAGS[language]}</span>
              <span>{LANGUAGE_NAMES[language]}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(LANGUAGE_NAMES) as Language[]).map((lang) => (
            <SelectItem key={lang} value={lang}>
              <span className="flex items-center gap-2">
                <span>{LANGUAGE_FLAGS[lang]}</span>
                <span>{LANGUAGE_NAMES[lang]}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

