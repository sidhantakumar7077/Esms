import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'esms.themeMode';

// ---- colour helpers -------------------------------------------------------

type RGBA = { r: number; g: number; b: number; a: number };

function parseColor(input: string): RGBA | null {
  const hex = input.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) {
      h = h.split('').map(ch => ch + ch).join('');
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgba = input.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)$/i);
  if (rgba) {
    return { r: +rgba[1], g: +rgba[2], b: +rgba[3], a: rgba[4] !== undefined ? +rgba[4] : 1 };
  }
  return null;
}

function toHsl({ r, g, b }: RGBA) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) { h = ((gn - bn) / d) % 6; }
    else if (max === gn) { h = (bn - rn) / d + 2; }
    else { h = (rn - gn) / d + 4; }
    h *= 60;
    if (h < 0) { h += 360; }
  }
  return { h, s, l };
}

function fromHsl(h: number, s: number, l: number, a: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v: number) => Math.round((v + m) * 255);
  return a < 1 ? `rgba(${to(r)},${to(g)},${to(b)},${a})` : `rgb(${to(r)},${to(g)},${to(b)})`;
}

// Light surface colour -> its dark-mode equivalent (dark / brand colours are left alone).
function darkenSurface(input: string): string {
  const c = parseColor(input);
  if (!c) { return input; }
  const { h, s, l } = toHsl(c);
  if (l <= 0.6) { return input; }
  const l2 = 0.075 + (l - 0.6) * 0.22;
  const s2 = Math.min(s, 1) * 0.55 + 0.12;
  return fromHsl(h || 218, s2, l2, c.a);
}

// Dark text colour -> light equivalent (light colours such as white are left alone).
function lightenText(input: string): string {
  const c = parseColor(input);
  if (!c) { return input; }
  const { h, s, l } = toHsl(c);
  if (l >= 0.62) { return input; }
  if (s > 0.5 && l > 0.3) {
    // saturated brand tones (blue, teal, orange...) just need to be brighter
    return fromHsl(h, Math.min(s, 0.95), Math.min(0.68, l + 0.2), c.a);
  }
  return fromHsl(h || 218, Math.min(s, 0.45), 0.92 - l * 0.45, c.a);
}

// ---- palettes -------------------------------------------------------------

const light = {
  title: '#0B1F4D',
  text: '#3F4B6B',
  placeholder: '#8A94AD',
  surface: '#FFFFFF',
  page: '#FFFFFF',
  accent: '#0A5CE0',
  inputBg: '#EBF0FA',
  overlay: 'rgba(2,11,61,0.45)',
};

const dark: typeof light = {
  title: '#EAF0FF',
  text: '#A9B6D3',
  placeholder: '#7482A3',
  surface: '#17223A',
  page: '#0B1322',
  accent: '#5B9BFF',
  inputBg: '#1C2943',
  overlay: 'rgba(0,0,0,0.6)',
};

export type Theme = typeof light & {
  mode: ThemeMode;
  isDark: boolean;
  /** Background / border colour written for light mode -> adapted in dark mode. */
  bg: (color: string) => string;
  /** Text / icon colour written for light mode -> adapted in dark mode. */
  fg: (color: string) => string;
};

function buildTheme(mode: ThemeMode): Theme {
  const isDark = mode === 'dark';
  return {
    ...(isDark ? dark : light),
    mode,
    isDark,
    bg: color => (isDark ? darkenSurface(color) : color),
    fg: color => (isDark ? lightenText(color) : color),
  };
}

// ---- context --------------------------------------------------------------

type ThemeContextValue = { theme: Theme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue>({
  theme: buildTheme('light'),
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to light; a saved user preference (below) still overrides it.
  const [mode, setMode] = useState<ThemeMode>('light');

  // Restore the saved preference (if the user chose one before).
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (saved === 'light' || saved === 'dark') {
          setMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setMode(prev => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ theme: buildTheme(mode), toggleTheme }), [mode, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext).theme;
export const useThemeToggle = () => useContext(ThemeContext).toggleTheme;
