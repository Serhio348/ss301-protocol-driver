const mainItems = ["Обзор", "Устройства", "Подключения", "Журнал событий"];
const configItems = ["Профили чтения", "Экспорт", "Пользователи", "Настройки"];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__brand-badge">P</span>
        <span>SS301 Monitor</span>
      </div>

      <div className="sidebar__group">
        {mainItems.map((item, idx) => (
          <button
            key={item}
            type="button"
            className={`sidebar__item${idx === 0 ? " sidebar__item--active" : ""}`}
          >
            <span className="sidebar__item-dot" aria-hidden="true" />
            {item}
          </button>
        ))}
      </div>

      <div className="sidebar__title">Система</div>
      <div className="sidebar__group">
        {configItems.map((item) => (
          <button key={item} type="button" className="sidebar__item">
            <span className="sidebar__item-dot" aria-hidden="true" />
            {item}
          </button>
        ))}
      </div>
    </aside>
  );
}
