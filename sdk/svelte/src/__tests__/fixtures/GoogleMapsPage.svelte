<script module lang="ts">
import type { ConsentSnapshot, CookieYesConfig } from "@cookieyes/core";

// One object, because the provider reuses the running runtime only for the same config object.
const config: CookieYesConfig = { mode: "cookie-only", regulation: "GDPR" };
</script>

<script lang="ts">
  import CookieYesProvider from "../../context/CookieYesProvider.svelte";
  import GoogleMapsEmbed from "../../controls/GoogleMapsEmbed.svelte";

  // A page with one Google map, rendered on the server and hydrated in the test.
  let { spec }: { spec: { initialConsent?: ConsentSnapshot | null } } = $props();
</script>

<CookieYesProvider {config} initialConsent={spec.initialConsent}>
  <GoogleMapsEmbed
    src="https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d2689.2!2d-122.35!3d47.62"
    title="Map of our office"
  />
</CookieYesProvider>
