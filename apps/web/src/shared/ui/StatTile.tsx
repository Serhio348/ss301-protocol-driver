import "./StatTile.css";

type StatTileProps = {
  label: string;
  value: string;
  icon: string;
};

export function StatTile({ label, value, icon }: StatTileProps) {
  return (
    <div className="stat-tile">
      <span className="stat-tile__icon" aria-hidden="true">
        {icon}
      </span>
      <div className="stat-tile__text">
        <span className="stat-tile__label">{label}</span>
        <strong className="stat-tile__value">{value}</strong>
      </div>
    </div>
  );
}
