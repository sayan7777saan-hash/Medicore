import { createContext, useContext, createSignal, JSX } from 'solid-js';
import { translations, type Lang } from './i18n/translations';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  language: Lang;
}

interface AppContextType {
  user: () => User | null;
  setUser: (u: User | null) => void;
  lang: () => Lang;
  setLang: (l: Lang) => void;
  t: () => typeof translations['en'];
  logout: () => void;
}

const AppContext = createContext<AppContextType>();

export function AppProvider(props: { children: JSX.Element }) {
  const savedUser = localStorage.getItem('user');
  const [user, setUser] = createSignal<User | null>(savedUser ? JSON.parse(savedUser) : null);
  const [lang, setLang] = createSignal<Lang>((user()?.language as Lang) || 'en');

  const t = () => translations[lang()];

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const handleSetUser = (u: User | null) => {
    setUser(u);
    if (u) {
      localStorage.setItem('user', JSON.stringify(u));
      setLang(u.language);
    } else {
      localStorage.removeItem('user');
    }
  };

  return (
    <AppContext.Provider value={{ user, setUser: handleSetUser, lang, setLang, t, logout }}>
      {props.children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
