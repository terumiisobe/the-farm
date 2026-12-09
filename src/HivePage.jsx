import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BotLink, Button } from "./bombus";
import { HoneyBlock, LoadingPots, UnknownMark } from "./Decor.jsx";
import HiveCard from "./HiveCard.jsx";
import { WHATSAPP_URL } from "./contact.js";
import { fitLine } from "./data/fitLine.js";
import { findHive, offlineNote } from "./data/hivePage.js";
import { parsePublicSnapshot } from "./data/publicSnapshot.js";
import { parseRoute } from "./data/route.js";
import {
  clearSnapshot,
  planRequest,
  readSnapshot,
  resolveFailure,
  resolveSkipped,
  saveSnapshot,
} from "./data/snapshotCache.js";

const LOAD_TIMEOUT_MS = 15000;
const API_BASE = typeof import.meta.env?.VITE_API_BASE_URL === "string"
  ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "")
  : "";

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const NO_STORAGE = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/** One line, fitted by measuring: starts big and shrinks until it sits beside the logo. */
function FitTitle({ lead, name, nameFirst = false, tail = "" }) {
  const ref = useRef(null);
  const fit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { size } = fitLine((px) => {
      el.style.fontSize = `${px}px`;
      return el.scrollWidth <= el.clientWidth;
    });
    el.style.fontSize = `${size}px`;
  }, []);

  useLayoutEffect(() => {
    fit();
  }, [fit, lead, name, tail]);

  useEffect(() => {
    let live = true;
    const refit = () => {
      if (live) fit();
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    window.addEventListener("resize", refit);
    return () => {
      live = false;
      window.removeEventListener("resize", refit);
    };
  }, [fit]);

  return (
    <h1 className="qr-title" ref={ref}>
      {nameFirst ? null : <span className="qr-title__lead">{lead}</span>}
      <b className="qr-title__name">{name}</b>
      {nameFirst ? <span className="qr-title__lead">{tail}</span> : null}
    </h1>
  );
}

function Header({ name, generic }) {
  return (
    <header className="qr-top">
      <HoneyBlock className="qr-top__logo" />
      {generic
        ? <FitTitle nameFirst name="Bombus" tail=" - assistente de manejo" />
        : <FitTitle lead="Bem-vindo ao " name={name} />}
    </header>
  );
}

function Notice({ icon, title, text, action, children }) {
  return (
    <div className="qr-notice">
      {icon}
      {text ? (
        <div className="qr-box" role="alert">
          <p className="qr-box__title">{title}</p>
          <p className="qr-box__text">{text}</p>
        </div>
      ) : null}
      {action}
      {children}
    </div>
  );
}

function RetryButton({ onRetry }) {
  return (
    <Button type="button" variant="secondary" onClick={onRetry}>
      Tentar novamente
    </Button>
  );
}

function Loading() {
  return (
    <div className="qr-notice qr-notice--loading">
      <LoadingPots />
      <p className="qr-box__title" role="status">Carregando colmeias…</p>
      <p className="qr-box__text">
        Estamos guardando todas as colmeias deste meliponário pra você poder acessar mesmo sem internet.
      </p>
      <div className="qr-bar" aria-hidden="true"><span className="qr-bar__run" /></div>
    </div>
  );
}

function Footer({ online, savedAt }) {
  return (
    <p className="qr-foot" role="status">
      {online === null ? null : (
        <>
          <span
            className={online ? "qr-foot__dot qr-foot__dot--on" : "qr-foot__dot qr-foot__dot--off"}
            aria-hidden="true"
          />
          {online ? "Com conexão" : offlineNote(savedAt)}
        </>
      )}
    </p>
  );
}

/**
 * Public hive page (QR link). Shows one hive card from the cached or fresh meliponário snapshot.
 *
 * @param {{
 *   location?: { pathname: string, hash: string },
 *   storage?: Storage | null,
 *   fetch?: typeof globalThis.fetch,
 *   now?: () => number,
 *   today?: string,
 *   apiBase?: string,
 * }} props
 */
export default function HivePage({
  location = globalThis.location,
  storage = defaultStorage(),
  fetch: fetchImpl,
  now = Date.now,
  today,
  apiBase = API_BASE,
}) {
  const route = useMemo(
    () => parseRoute(location.pathname, location.hash),
    [location.pathname, location.hash],
  );
  const store = storage ?? NO_STORAGE;
  const [attempt, setAttempt] = useState(0);
  // data: { snapshot, savedAt, fromCache, pending } | null. screen: "loading" | "data" | "offline" | "error".
  const [state, setState] = useState({ screen: "loading", data: null });

  const hiveKey = route.kind === "hive" ? `${route.meliponarioId}/${route.code}/${route.token ?? ""}` : "";

  useEffect(() => {
    if (route.kind !== "hive") {
      setState({ screen: "error", data: null });
      return undefined;
    }
    const { meliponarioId, token } = route;
    const cached = readSnapshot(store, meliponarioId, now());
    const online = globalThis.navigator?.onLine;
    const plan = planRequest({ online, token });
    const cacheData = cached
      ? { snapshot: cached.snapshot, savedAt: cached.savedAt, fromCache: true, pending: plan.fetch }
      : null;

    function settle(outcome) {
      if (outcome.clear) clearSnapshot(store, meliponarioId);
      if (outcome.screen === "cache" && cacheData) {
        setState({ screen: "data", data: { ...cacheData, pending: false } });
      } else {
        setState({ screen: outcome.screen, data: null });
      }
    }

    if (!plan.fetch) {
      settle(resolveSkipped({ reason: plan.reason, hasCache: Boolean(cached) }));
      return undefined;
    }

    setState(cacheData ? { screen: "data", data: cacheData } : { screen: "loading", data: null });

    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);
    const doFetch = fetchImpl ?? globalThis.fetch.bind(globalThis);

    (async () => {
      let res;
      try {
        res = await doFetch(`${apiBase}/v1/public/meliponarios/${meliponarioId}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
          signal: controller.signal,
        });
      } catch (err) {
        clearTimeout(timer);
        if (cancelled) return;
        console.error(err);
        settle(resolveFailure({ failure: "network", hasCache: Boolean(cached) }));
        return;
      }
      clearTimeout(timer);
      if (cancelled) return;
      if (!res.ok) {
        settle(resolveFailure({ failure: res.status, hasCache: Boolean(cached) }));
        return;
      }
      try {
        const snapshot = parsePublicSnapshot(await res.json());
        if (cancelled) return;
        const savedAt = now();
        saveSnapshot(store, meliponarioId, snapshot, savedAt);
        setState({ screen: "data", data: { snapshot, savedAt, fromCache: false, pending: false } });
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        settle(resolveFailure({ failure: 500, hasCache: Boolean(cached) }));
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hiveKey, route.kind, attempt, apiBase]);

  const { screen, data } = state;
  const hive = data ? findHive(data.snapshot, route.kind === "hive" ? route.code : "") : null;
  const farmName = data ? data.snapshot.farmName : null;

  useEffect(() => {
    document.title = hive && farmName ? `Colmeia ${hive.code} · ${farmName}` : "Bombus";
  }, [hive, farmName]);

  const retry = () => setAttempt((n) => n + 1);

  let body;
  if (screen === "data" && data) {
    body = hive ? (
      <HiveCard hive={hive} today={today} />
    ) : (
      <Notice
        icon={<UnknownMark />}
        title="Código não cadastrado."
        text="Cadastre a colmeia pelo WhatsApp."
        action={(
          <BotLink className="wa-header qr-wa" href={WHATSAPP_URL} title="Abrir WhatsApp" />
        )}
      />
    );
  } else if (screen === "offline") {
    body = (
      <Notice
        title="Sem internet agora."
        text="Abra este link uma vez com conexão. Depois ele funciona mesmo sem internet."
        action={<RetryButton onRetry={retry} />}
      />
    );
  } else if (screen === "error") {
    body = (
      <Notice
        title="Algo deu errado."
        text="Tente de novo em alguns instantes."
        action={<RetryButton onRetry={retry} />}
      />
    );
  } else {
    body = <Loading />;
  }

  const footer = screen === "data" && data
    ? <Footer online={data.fromCache ? (data.pending ? null : false) : true} savedAt={data.savedAt} />
    : null;

  return (
    <div className="qr-page">
      <Header name={farmName ?? "Bombus"} generic={screen === "error"} />
      <main className="qr-main">{body}</main>
      {footer}
    </div>
  );
}
