const PRODUCTION_BACKEND = "https://system.courseenglish.com";

export function getServerBackendOrigin() {
  return (
    process.env.BACKEND_ORIGIN?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ||
    PRODUCTION_BACKEND
  );
}

export async function proxyToBackend(request, apiPath, method, bodyText = null) {
  const backend = getServerBackendOrigin();
  const normalizedPath = apiPath.replace(/^\//, "");
  const requestUrl = new URL(request.url);
  const url = `${backend}/api/${normalizedPath}${requestUrl.search}`;

  const headers = new Headers();
  headers.set("Accept", "application/json");

  const auth = request.headers.get("authorization");
  if (auth) {
    headers.set("Authorization", auth);
  }

  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  const init = {
    method,
    headers,
    cache: "no-store",
  };

  if (method !== "GET" && method !== "HEAD") {
    init.body = bodyText ?? await request.text();
  }

  const response = await fetch(url, init);
  const body = await response.text();

  return new Response(body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("content-type") || "application/json",
    },
  });
}

const JOIN_REFERRAL_PATHS = [
  "courseenglish/student/referrals/join",
  "courseenglish/student/referrals",
];

export async function proxyJoinReferralProgram(request) {
  const bodyText = await request.text();
  let lastResponse = null;

  for (const path of JOIN_REFERRAL_PATHS) {
    const response = await proxyToBackend(request, path, "POST", bodyText);
    if (response.ok) {
      return response;
    }

    lastResponse = response;
    if (response.status !== 404 && response.status !== 405) {
      return response;
    }
  }

  if (lastResponse) {
    const backendMessage = await lastResponse.clone().text().catch(() => "");
    const backendUnavailable = /not supported|could not be found/i.test(backendMessage);

    if (backendUnavailable) {
      return Response.json(
        {
          success: false,
          message: "Referral join is not available on the server yet. Please try again later or contact support.",
        },
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  }

  return lastResponse ?? Response.json(
    { success: false, message: "Referral join failed." },
    { status: 500, headers: { "Content-Type": "application/json" } },
  );
}
