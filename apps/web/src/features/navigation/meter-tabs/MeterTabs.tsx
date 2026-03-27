export type MeterTabId =
  | "main"
  | "energy"
  | "power"
  | "slices"
  | "tariffs"
  | "calendar"
  | "monitoring"
  | "events"
  | "config"
  | "display";

const tabs: Array<{ id: MeterTabId; label: string }> = [
  { id: "main", label: "Основные" },
  { id: "energy", label: "Энергия" },
  { id: "power", label: "Мощность" },
  { id: "slices", label: "Срезы" },
  { id: "tariffs", label: "Тарифы" },
  { id: "calendar", label: "Календарь" },
  { id: "monitoring", label: "Мониторинг" },
  { id: "events", label: "События" },
  { id: "config", label: "Конфигурация" },
  { id: "display", label: "Индикация" },
];

type MeterTabsProps = {
  activeTab: MeterTabId;
  onChange: (tab: MeterTabId) => void;
};

export function MeterTabs({ activeTab, onChange }: MeterTabsProps) {
  return (
    <div className="meter-tabs" role="tablist" aria-label="Разделы счетчика">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === activeTab}
          className={`meter-tabs__item${tab.id === activeTab ? " meter-tabs__item--active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
