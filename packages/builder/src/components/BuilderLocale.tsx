import { useCallback, use, createContext } from "react";
import type { ReactNode } from "react";
type Messages = Readonly<Record<string, string>>;
const LocaleContext = createContext<Messages>({});
export function BuilderLocale({
  children,
  messages,
  lang,
  dir = "ltr",
}: {
  children: ReactNode;
  messages: Messages;
  lang: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <LocaleContext.Provider value={messages}>
      <div lang={lang} dir={dir}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}
export function useLabels() {
  const messages = use(LocaleContext);
  return useCallback(
    (key: string, fallback = key) =>
      typeof messages[key] === "string" ? messages[key] : fallback,
    [messages],
  );
}
