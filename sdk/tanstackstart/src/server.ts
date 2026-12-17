// Server-only: Start's import protection fails the build when browser code imports this entry.
// The isomorphic `loadConsent` lives in the main entry.
import "@tanstack/react-start/server-only";

/** The request readers for any server context Start offers, and the region report's types. */
export {
  getServerConsent,
  getServerRegion,
  type ServerDrivingSignal,
  type ServerRegionInfo,
} from "./server-helpers.js";
