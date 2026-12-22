import { Monitor, Moon, Sun } from "lucide-react";

export type ThemePref = "system" | "light" | "dark";

interface ThemeToggleProps {
  value: ThemePref;
  onChange: (next: ThemePref) => void;
}

export function ThemeToggle({ value, onChange }: ThemeToggleProps) {
  const options: { id: ThemePref; label: string; icon: typeof Sun }[] = [
    { id: "system", label: "System", icon: Monitor },
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
  ];

  return (
    <div className="segmented" role="group" aria-label="Color theme">
      {options.map((opt) => {
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={value === opt.id}
            onClick={() => onChange(opt.id)}
            title={`Use ${opt.label.toLowerCase()} theme`}
          >
            <Icon size={13} aria-hidden="true" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
