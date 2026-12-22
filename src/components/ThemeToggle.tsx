import { Monitor, Moon, Sun } from "lucide-react";

export type ThemePref = "system" | "light" | "dark";

interface ThemeToggleProps {
  value: ThemePref;
  onChange: (next: ThemePref) => void;
}

export function ThemeToggle({ value, onChange }: ThemeToggleProps) {
  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      <button
        type="button"
        className="theme-btn"
        aria-pressed={value === "system"}
        onClick={() => onChange("system")}
        title="Use system theme"
      >
        <Monitor size={13} aria-hidden="true" />
        <span className="theme-label">System</span>
      </button>
      <button
        type="button"
        className="theme-btn"
        aria-pressed={value === "light"}
        onClick={() => onChange("light")}
        title="Use light theme"
      >
        <Sun size={13} aria-hidden="true" />
        <span className="theme-label">Light</span>
      </button>
      <button
        type="button"
        className="theme-btn"
        aria-pressed={value === "dark"}
        onClick={() => onChange("dark")}
        title="Use dark theme"
      >
        <Moon size={13} aria-hidden="true" />
        <span className="theme-label">Dark</span>
      </button>
    </div>
  );
}
