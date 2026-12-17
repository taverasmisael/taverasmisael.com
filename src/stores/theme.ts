import { createStore } from "solid-js";

type ThemeMode = "light" | "dark" | "auto";
interface Theme {
  mode: ThemeMode;
}
const [theme, setTheme] = createStore<Theme>({ mode: "auto" });

export const toggleTheme = () => {
  const newTheme = theme.mode === "light" ? "dark" : "light";
  setTheme(s => {
    s.mode = newTheme;
  });
  localStorage.theme = newTheme;
  document.documentElement.classList.toggle("dark");
};

export const initTheme = () => {
  const theme = localStorage.getItem("theme") ?? "auto";

  setTheme(s => {
    s.mode = theme as ThemeMode;
  });

  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
};

export const getTheme = () => theme.mode;
