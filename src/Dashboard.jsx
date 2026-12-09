import { useEffect, useRef, useState } from "react";
import { Button, HiveMap, BotLink } from "./bombus";
import { CardOvals, HoneyBlock, NoticeArt, NoticePots, PageOvals } from "./Decor.jsx";
import HiveCard from "./HiveCard.jsx";
import MapLegend from "./MapLegend.jsx";
import { totalLine } from "./data/hiveSummary.js";
import useNarrow from "./useNarrow.js";

const NOTICES = {
  loading: {
    role: "status",
    text: "Carregando colmeias…",
    retry: false,
  },
  unauthorized: {
    role: "alert",
    text: "Não foi possível confirmar seu acesso a este meliponário.",
    retry: false,
  },
  "not-found": {
    role: "alert",
    text: "Não encontramos este meliponário ou você não tem acesso a ele.",
    retry: false,
  },
  unavailable: {
    role: "alert",
    text: "Não foi possível carregar as colmeias agora.",
    retry: true,
  },
};

export default function Dashboard({ view, whatsappUrl, onRetry, today }) {
  const narrow = useNarrow();
  const stageRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const ready = view.phase === "ready";
  const title = ready ? view.farm.name : "Bombus";
  const address = ready && typeof view.farm.address === "string" ? view.farm.address.trim() : "";
  const notice = ready ? null : NOTICES[view.phase === "failed" ? view.reason : "loading"];

  useEffect(() => {
    setSelected(null);
  }, [view.mapKey, ready]);

  const surfaceOf = () => stageRef.current && stageRef.current.querySelector('[role="application"]');

  // The vendored map clears its own selection on Escape without calling onSelect,
  // so closing the card replays Escape on the map surface to keep both in sync,
  // then returns focus to the surface (the focused close button is about to unmount).
  function closeCard() {
    const surface = surfaceOf();
    if (surface) {
      surface.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      surface.focus();
    }
    setSelected(null);
  }

  function onStageKeyDown(event) {
    if (event.key !== "Escape") return;
    const surface = surfaceOf();
    // Outside the surface (card, zoom buttons, grab bar) the map never sees Escape: forward it.
    if (surface && !surface.contains(event.target)) {
      if (selected) closeCard();
    } else setSelected(null);
  }

  const whatsapp = <BotLink className="wa-header" href={whatsappUrl} title="WhatsApp" />;

  return (
    <div className={narrow ? "page is-narrow" : "page"}>
      {narrow ? null : <PageOvals />}
      <header className="top">
        {narrow ? <CardOvals /> : null}
        <HoneyBlock />
        <div className="top__text">
          <h1>{title}</h1>
          {!narrow && address ? <p className="top__address">{address}</p> : null}
          {narrow && ready ? <p className="top__total">{totalLine(view.farm.hives.length)}</p> : null}
        </div>
        {narrow ? null : whatsapp}
      </header>
      {ready ? (
        <div className="map-stage" ref={stageRef} onKeyDown={onStageKeyDown}>
          {/* Overlays come first in the DOM: the status line must stay directly before the map. */}
          {narrow ? null : <MapLegend hives={view.farm.hives} />}
          {selected ? (
            <HiveCard
              key={String(selected.code)}
              hive={selected}
              today={today}
              narrow={narrow}
              onClose={closeCard}
            />
          ) : null}
          <p className="map-status" role="status">{view.basemapStatus}</p>
          <HiveMap
            key={view.mapKey}
            hives={view.farm.hives}
            sections={view.farm.sections}
            basemap={view.basemap}
            height="100%"
            maxZoom={view.maxZoom}
            minZoom={view.minZoom}
            center={view.center}
            zoom={view.zoom}
            onSelect={setSelected}
          />
        </div>
      ) : (
        <div className="notice-area">
          <NoticePots />
          <div className="notice-card">
            <NoticeArt />
            <p role={notice.role}>{notice.text}</p>
            {notice.retry ? (
              <Button type="button" variant="secondary" onClick={onRetry}>
                Tentar novamente
              </Button>
            ) : null}
          </div>
        </div>
      )}
      {narrow ? <div className="wa-bar">{whatsapp}</div> : null}
    </div>
  );
}
