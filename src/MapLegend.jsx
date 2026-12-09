import { StatusBadge } from "./bombus";
import { legendCounts, totalLine } from "./data/hiveSummary.js";

export default function MapLegend({ hives }) {
  const rows = legendCounts(hives);
  return (
    <div className="map-legend">
      <p className="map-legend__total">{totalLine(hives.length)}</p>
      {rows.length > 0 ? (
        <ul className="map-legend__list">
          {rows.map((row) => (
            <li key={row.key} className="map-legend__row">
              <StatusBadge status={row.key} size="sm" label={row.label} />
              <span className="map-legend__count">{row.count}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
