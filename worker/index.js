import { onRequestGet as certificatesGet, onRequestPut as certificatesPut } from "../functions/api/certificates.js";
import {
  onRequestGet as certificateGet,
  onRequestPut as certificatePut,
  onRequestDelete as certificateDelete,
} from "../functions/api/certificate/[slug].js";
import {
  adminPublishConfigured,
  githubPublishConfigured,
} from "../functions/_lib/env-bindings.js";
import { onRequestGet as siteStatusGet, onRequestPut as siteStatusPut } from "../functions/api/site-status.js";
import {
  onRequestGet as loginLocationsGet,
  onRequestPost as loginLocationsPost,
  onRequestDelete as loginLocationsDelete,
} from "../functions/api/login-locations.js";
import {
  onRequestGet as scanEventsGet,
  onRequestPost as scanEventsPost,
  onRequestPatch as scanEventsPatch,
  onRequestDelete as scanEventsDelete,
} from "../functions/api/scan-events.js";

export default {
  async fetch(request, env, _ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/login-locations") {
      const context = { env, request };
      if (request.method === "GET") return loginLocationsGet(context);
      if (request.method === "POST") return loginLocationsPost(context);
      if (request.method === "DELETE") return loginLocationsDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/scan-events") {
      const context = { env, request };
      if (request.method === "GET") return scanEventsGet(context);
      if (request.method === "POST") return scanEventsPost(context);
      if (request.method === "PATCH") return scanEventsPatch(context);
      if (request.method === "DELETE") return scanEventsDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/site-status") {
      const context = { env, request };
      if (request.method === "GET") return siteStatusGet(context);
      if (request.method === "PUT") return siteStatusPut(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/publish-health" && request.method === "GET") {
      const github = githubPublishConfigured(env);
      const authConfigured = adminPublishConfigured(env);
      const d1 = Boolean(env?.Dastak_binding ?? env?.DB);
      const ok = d1 || github;
      return new Response(
        JSON.stringify({
          d1,
          github,
          authConfigured,
          hint: ok
            ? d1
              ? "ok-d1"
              : "ok"
            : "Set D1 binding or GITHUB_TOKEN; build command npm run deploy",
        }),
        { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    }

    if (pathname === "/api/certificates") {
      const context = { env, request };
      if (request.method === "GET") return certificatesGet(context);
      if (request.method === "PUT") return certificatesPut(context);
      if (request.method === "POST") {
        const { onRequestPost: certificatesPost } = await import("../functions/api/certificates.js");
        return certificatesPost(context);
      }
      return new Response("Method Not Allowed", { status: 405 });
    }

    const certPrefix = "/api/certificate/";
    if (pathname.startsWith(certPrefix)) {
      const slug = decodeURIComponent(pathname.slice(certPrefix.length).split("/")[0] || "");
      const context = { env, request, params: { slug } };
      if (request.method === "GET") return certificateGet(context);
      if (request.method === "PUT") return certificatePut(context);
      if (request.method === "DELETE") return certificateDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/permits") {
      const { onRequestGet: permitsGet, onRequestPut: permitsPut } = await import("../functions/api/permits.js");
      const context = { env, request };
      if (request.method === "GET") return permitsGet(context);
      if (request.method === "PUT") return permitsPut(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    const permitPrefix = "/api/permit/";
    if (pathname.startsWith(permitPrefix)) {
      const slug = decodeURIComponent(pathname.slice(permitPrefix.length).split("/")[0] || "");
      const { onRequestGet: permitGet, onRequestPut: permitPut, onRequestDelete: permitDelete } = await import(
        "../functions/api/permit/[slug].js"
      );
      const context = { env, request, params: { slug } };
      if (request.method === "GET") return permitGet(context);
      if (request.method === "PUT") return permitPut(context);
      if (request.method === "DELETE") return permitDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/rta-permits") {
      const { onRequestGet: rtaPermitsGet, onRequestPut: rtaPermitsPut } = await import("../functions/api/rta-permits.js");
      const context = { env, request };
      if (request.method === "GET") return rtaPermitsGet(context);
      if (request.method === "PUT") return rtaPermitsPut(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/pta-renewals") {
      const { onRequestGet: renewalGet, onRequestPut: renewalPut } = await import("../functions/api/pta-renewals.js");
      const context = { env, request };
      if (request.method === "GET") return renewalGet(context);
      if (request.method === "PUT") return renewalPut(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    const renewalPrefix = "/api/pta-renewal/";
    if (pathname.startsWith(renewalPrefix)) {
      const slug = decodeURIComponent(pathname.slice(renewalPrefix.length).split("/")[0] || "");
      const { onRequestGet: renewalItemGet, onRequestPut: renewalItemPut, onRequestDelete: renewalItemDelete } = await import(
        "../functions/api/pta-renewal/[slug].js"
      );
      const context = { env, request, params: { slug } };
      if (request.method === "GET") return renewalItemGet(context);
      if (request.method === "PUT") return renewalItemPut(context);
      if (request.method === "DELETE") return renewalItemDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    const rtaPermitPrefix = "/api/rta-permit/";
    if (pathname.startsWith(rtaPermitPrefix)) {
      const slug = decodeURIComponent(pathname.slice(rtaPermitPrefix.length).split("/")[0] || "");
      const { onRequestGet: rtaPermitGet, onRequestPut: rtaPermitPut, onRequestDelete: rtaPermitDelete } = await import(
        "../functions/api/rta-permit/[slug].js"
      );
      const context = { env, request, params: { slug } };
      if (request.method === "GET") return rtaPermitGet(context);
      if (request.method === "PUT") return rtaPermitPut(context);
      if (request.method === "DELETE") return rtaPermitDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    if (pathname === "/api/arms-licenses") {
      const { onRequestGet: armsLicensesGet, onRequestPut: armsLicensesPut } = await import("../functions/api/arms-licenses.js");
      const context = { env, request };
      if (request.method === "GET") return armsLicensesGet(context);
      if (request.method === "PUT") return armsLicensesPut(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    const armsLicensePrefix = "/api/arms-license/";
    if (pathname.startsWith(armsLicensePrefix)) {
      const slug = decodeURIComponent(pathname.slice(armsLicensePrefix.length).split("/")[0] || "");
      const { onRequestGet: armsGet, onRequestPut: armsPut, onRequestDelete: armsDelete } = await import(
        "../functions/api/arms-license/[slug].js"
      );
      const context = { env, request, params: { slug } };
      if (request.method === "GET") return armsGet(context);
      if (request.method === "PUT") return armsPut(context);
      if (request.method === "DELETE") return armsDelete(context);
      return new Response("Method Not Allowed", { status: 405 });
    }

    return env.ASSETS.fetch(request);
  },
};
