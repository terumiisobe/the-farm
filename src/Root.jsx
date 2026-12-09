import App from "./App.jsx";
import HivePage from "./HivePage.jsx";
import { parseRoute } from "./data/route.js";

export default function Root({ location = globalThis.location, ...rest }) {
  const route = parseRoute(location.pathname, location.hash);
  if (route.kind === "dashboard") return <App />;
  return <HivePage location={location} {...rest} />;
}
