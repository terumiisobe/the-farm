// Decorative inline SVGs. Fills come from app.css classes (design tokens), never from hex values.

export function HoneyBlock({ className = "" }) {
  return (
    <svg className={`honey-block ${className}`.trim()} viewBox="0 0 72 72" aria-hidden="true" focusable="false">
      <rect className="honey-block__tile" x="0" y="0" width="72" height="72" rx="18" />
      <rect className="honey-block__pot" x="18" y="24" width="18" height="24" rx="9" />
      <rect className="honey-block__pot" x="40" y="38" width="18" height="24" rx="9" />
    </svg>
  );
}

const OVALS = [
  { cls: "oval--vanilla oval--tr", rx: 70, ry: 91 },
  { cls: "oval--jasmine oval--tr-sm", rx: 18, ry: 23 },
  { cls: "oval--cornsilk oval--tc", rx: 44, ry: 57 },
  { cls: "oval--vanilla oval--bl", rx: 80, ry: 104 },
  { cls: "oval--amber oval--br", rx: 56, ry: 73 },
  { cls: "oval--naples oval--bc", rx: 12, ry: 16 },
];

// Soft honey ovals at the page edges. Positioned by CSS; hidden behind cards by stacking order.
export function PageOvals() {
  return (
    <div className="page-ovals" aria-hidden="true">
      {OVALS.map((oval) => (
        <svg
          key={oval.cls}
          className={`oval ${oval.cls}`}
          viewBox={`0 0 ${oval.rx * 2} ${oval.ry * 2}`}
          width={oval.rx * 2}
          height={oval.ry * 2}
          focusable="false"
        >
          <ellipse cx={oval.rx} cy={oval.ry} rx={oval.rx} ry={oval.ry} />
        </svg>
      ))}
    </div>
  );
}

// Two soft ovals in the right corner of the phone header card.
export function CardOvals() {
  return (
    <svg className="card-ovals" viewBox="0 0 120 84" aria-hidden="true" focusable="false">
      <ellipse className="card-ovals__a" cx="96" cy="10" rx="34" ry="44" />
      <ellipse className="card-ovals__b" cx="50" cy="70" rx="9" ry="12" />
    </svg>
  );
}

// Small illustration for the notice card: two upright pots.
export function NoticeArt() {
  return (
    <svg className="notice-art" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
      <rect className="notice-art__a" x="14" y="16" width="20" height="28" rx="10" />
      <rect className="notice-art__b" x="38" y="30" width="20" height="28" rx="10" />
    </svg>
  );
}

// Faint pots scattered over the sunken notice area.
export function NoticePots() {
  return (
    <div className="notice-pots" aria-hidden="true">
      <svg className="notice-pots__a" viewBox="0 0 24 32" width="48" height="64" focusable="false">
        <rect x="0" y="0" width="24" height="32" rx="12" />
      </svg>
      <svg className="notice-pots__b" viewBox="0 0 24 32" width="36" height="48" focusable="false">
        <rect x="0" y="0" width="24" height="32" rx="12" />
      </svg>
      <svg className="notice-pots__c" viewBox="0 0 24 32" width="30" height="40" focusable="false">
        <rect x="0" y="0" width="24" height="32" rx="12" />
      </svg>
    </div>
  );
}
