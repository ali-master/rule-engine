import { useContext, createContext } from "react";
import type { ReactNode } from "react";
type Messages = Readonly<Record<string, string>>;
const Locale = createContext<Messages>({});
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
    <Locale.Provider value={messages}>
      <div lang={lang} dir={dir}>
        {children}
      </div>
    </Locale.Provider>
  );
}
export function useLabels() {
  const messages = useContext(Locale);
  return (key: string, fallback = key) =>
    typeof messages[key] === "string" ? messages[key] : fallback;
}
