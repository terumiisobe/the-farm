import { useState } from "react";
import { HiveIcon, StatusBadge } from "./bombus";
import { formatDate, relativeDays, sheetSummary } from "./data/hiveSummary.js";
import { DriftPots } from "./Decor.jsx";

function CloseButton({ onClose }) {
  return (
    <button type="button" className="hive-card__close" aria-label="Fechar detalhes" onClick={onClose}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function Tile({ label, children }) {
  return (
    <div className="hive-card__tile">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Details({ hive, today, statusRow = false }) {
  const added = hive.addedAt || hive.installed;
  const rel = relativeDays(hive.lastInspection, today);
  const last = hive.lastInspection
    ? formatDate(hive.lastInspection) + (rel ? ` · ${rel}` : "")
    : "—";
  const visits = Array.isArray(hive.visits) ? hive.visits.slice(0, 3) : [];
  return (
    <div className="hive-card__body">
      {hive.species || hive.scientificName ? (
        <p className="hive-card__species">
          {hive.species ? <span>{hive.species}</span> : null}
          {hive.scientificName ? <em>{hive.scientificName}</em> : null}
        </p>
      ) : null}
      <dl className="hive-card__tiles">
        <Tile label="Adicionada em">{formatDate(added)}</Tile>
        <Tile label="Última revisão em">{last}</Tile>
      </dl>
      {statusRow ? (
        <div className="hive-card__status">
          <h3 className="hive-card__label">Status</h3>
          <StatusBadge status={hive.status} />
        </div>
      ) : null}
      <div className="hive-card__notes">
        <h3 className="hive-card__label">Notas</h3>
        <p className={hive.notes ? "hive-card__note" : "hive-card__note is-empty"}>
          {hive.notes || "Sem notas."}
        </p>
      </div>
      {visits.length > 0 ? (
        <div className="hive-card__visits">
          <h3 className="hive-card__label">Últimas revisões</h3>
          <ul>
            {visits.map((visit, i) => (
              <li key={`${visit.date}-${i}`}>
                <span className="hive-card__visit-date">{formatDate(visit.date)}</span>
                {visit.note ? <span>{visit.note}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default function HiveCard({ hive, today, narrow = false, onClose }) {
  const [expanded, setExpanded] = useState(true);
  const name = `Detalhes da colmeia ${hive.code}`;

  // Page variant (public hive page): no close button, no bottom sheet.
  if (!onClose) {
    return (
      <section className="hive-card hive-card--page" aria-label={name}>
        <header className="hive-card__head">
          <DriftPots />
          <span className="hive-card__box"><HiveIcon size={32} /></span>
          <div className="hive-card__title">
            <span className="hive-card__eyebrow">Colmeia</span>
            <h2 className="hive-card__code" aria-label={`Colmeia ${hive.code}`}>{String(hive.code)}</h2>
          </div>
        </header>
        <Details hive={hive} today={today} statusRow />
      </section>
    );
  }

  if (!narrow) {
    return (
      <section className="hive-card" aria-label={name}>
        <header className="hive-card__head">
          <span className="hive-card__box"><HiveIcon size={32} /></span>
          <div className="hive-card__title">
            <span className="hive-card__eyebrow">Colmeia</span>
            <h2 className="hive-card__code" aria-label={`Colmeia ${hive.code}`}>{String(hive.code)}</h2>
          </div>
          <StatusBadge status={hive.status} />
          <CloseButton onClose={onClose} />
        </header>
        <Details hive={hive} today={today} />
      </section>
    );
  }

  const summary = sheetSummary(hive, today);
  return (
    <section className={expanded ? "hive-sheet" : "hive-sheet is-collapsed"} aria-label={name}>
      <button
        type="button"
        className="hive-sheet__grab"
        aria-expanded={expanded}
        aria-label={expanded ? "Recolher ficha" : "Abrir ficha"}
        onClick={() => setExpanded((open) => !open)}
      >
        <span className="hive-sheet__bar" aria-hidden="true" />
      </button>
      <div className="hive-sheet__summary">
        <span className="hive-card__box"><HiveIcon size={28} /></span>
        <div className="hive-sheet__main">
          <div className="hive-sheet__line">
            <h2 className="hive-card__code" aria-label={`Colmeia ${hive.code}`}>{String(hive.code)}</h2>
            <StatusBadge status={hive.status} size="sm" />
          </div>
          {summary ? <span className="hive-sheet__text">{summary}</span> : null}
        </div>
        <CloseButton onClose={onClose} />
      </div>
      {expanded ? <Details hive={hive} today={today} /> : null}
    </section>
  );
}
