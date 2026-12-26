// Client private-files Edge Function (optional deployment).
//
// Issues short-lived signed upload/download URLs for the PRIVATE
// "client-private" Storage bucket after re-validating the client's portal
// token + optional PIN against the database with the service-role key.
// The bucket has no anon policies, so these signed URLs are the only way
// a client can reach private objects. Paths are always scoped to
// "<project_id>/<token_id>/..." for uploads and must start with
// "<project_id>/" for downloads, so one client's link can never reach
// another project's files.
//
// Deploy (see README "Client workspace" section):
//   supabase functions deploy client-files --no-verify-jwt
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically by
// Supabase; never commit them or expose them to the browser. Optionally set
// CLIENT_FILES_ALLOWED_ORIGIN to your site origin to tighten CORS.
//
// Request (POST JSON):
//   { "action": "signed-upload",   "token": "...", "pin": "1234",
//     "file_name": "brief.pdf", "mime_type": "application/pdf",
//     "file_size": 12345 }
//   { "action": "signed-download", "token": "...", "pin": "1234",
//     "path": "<project_id>/<token_id>/...-brief.pdf" }
// Response:
//   { "ok": true, "path": "...", "signed_url": "https://...",
//     "token": "..." (upload only), "expires_in": 300 (download only) }
//   { "ok": false, "error": "invalid_token" | "pin_required" | ...,
//     "locked_until": "..." | null }

const BUCKET = "client-private";
const MAX_FILE_SIZE = 10485760; // 10 MiB, matches SQL + bucket limit
const DOWNLOAD_EXPIRES_IN = 300; // seconds
const UPLOAD_LIMIT_PER_HOUR = 30;
const DOWNLOAD_LIMIT_PER_HOUR = 240;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
  "text/csv",
  "application/zip",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
]);

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
// Auto-injected by Supabase; SERVICE_ROLE_KEY accepted as a manual fallback
// (set with `supabase secrets set`, never committed to the repo).
const SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  Deno.env.get("SERVICE_ROLE_KEY") ??
  "";
const ALLOWED_ORIGIN = Deno.env.get("CLIENT_FILES_ALLOWED_ORIGIN") ?? "*";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Max-Age": "86400",
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json" },
  });
}

function errorResponse(
  error: string,
  message: string,
  status: number,
  extra: Record<string, unknown> = {},
): Response {
  return jsonResponse({ ok: false, error, message, ...extra }, status);
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function serviceHeaders(extra: Record<string, string> = {}): HeadersInit {
  return {
    apikey: SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    ...extra,
  };
}

interface PortalToken {
  id: string;
  project_id: string;
  role: string | null;
  pin_hash: string | null;
  pin_failed_attempts: number | null;
  pin_locked_until: string | null;
  expires_at: string | null;
  revoked_at: string | null;
}

type AuthResult =
  | { ok: true; token: PortalToken; role: string }
  | { ok: false; response: Response };

async function authenticate(
  rawToken: unknown,
  rawPin: unknown,
): Promise<AuthResult> {
  if (typeof rawToken !== "string" || rawToken.length < 20) {
    return {
      ok: false,
      response: errorResponse("invalid_token", "Invalid or expired link", 401),
    };
  }
  const pin = typeof rawPin === "string" ? rawPin : "";
  const tokenHash = await sha256Hex(rawToken);
  const query = new URLSearchParams({
    select:
      "id,project_id,role,pin_hash,pin_failed_attempts,pin_locked_until,expires_at,revoked_at",
    token_hash: `eq.${tokenHash}`,
    limit: "1",
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/portal_tokens?${query}`, {
    headers: serviceHeaders(),
  });
  if (!res.ok) {
    console.error("portal_tokens lookup failed", res.status);
    return {
      ok: false,
      response: errorResponse("server_error", "File service unavailable", 502),
    };
  }
  const rows = (await res.json()) as PortalToken[];
  const token = rows[0];
  if (
    !token ||
    token.revoked_at !== null ||
    (token.expires_at !== null && new Date(token.expires_at) < new Date())
  ) {
    return {
      ok: false,
      response: errorResponse("invalid_token", "Invalid or expired link", 401),
    };
  }

  if (token.pin_hash !== null) {
    const lockedUntil = token.pin_locked_until
      ? new Date(token.pin_locked_until)
      : null;
    if (lockedUntil !== null && lockedUntil > new Date()) {
      return {
        ok: false,
        response: errorResponse(
          "pin_required",
          "PIN entry is temporarily locked",
          423,
          { locked_until: token.pin_locked_until },
        ),
      };
    }
    if (pin === "") {
      return {
        ok: false,
        response: errorResponse("pin_required", "A PIN is required", 401, {
          locked_until: null,
        }),
      };
    }
    // PIN hash format shared with the SQL RPCs: sha256_hex('red1-pin:' || pin)
    if ((await sha256Hex(`red1-pin:${pin}`)) !== token.pin_hash) {
      const attempts = (token.pin_failed_attempts ?? 0) + 1;
      const lockUntil =
        attempts >= 5
          ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
          : token.pin_locked_until;
      await fetch(
        `${SUPABASE_URL}/rest/v1/portal_tokens?id=eq.${token.id}`,
        {
          method: "PATCH",
          headers: serviceHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            pin_failed_attempts: attempts,
            pin_locked_until: lockUntil,
          }),
        },
      ).catch((err) => console.error("PIN failure update failed", err));
      return {
        ok: false,
        response: errorResponse("pin_required", "Incorrect PIN", 401, {
          locked_until:
            lockUntil !== null && new Date(lockUntil) > new Date()
              ? lockUntil
              : null,
        }),
      };
    }
  }

  if ((token.pin_failed_attempts ?? 0) !== 0 || token.pin_locked_until) {
    await fetch(`${SUPABASE_URL}/rest/v1/portal_tokens?id=eq.${token.id}`, {
      method: "PATCH",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ pin_failed_attempts: 0, pin_locked_until: null }),
    }).catch((err) => console.error("PIN reset failed", err));
  }

  return { ok: true, token, role: token.role ?? "owner" };
}

async function audit(
  token: PortalToken,
  role: string,
  eventType: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await fetch(`${SUPABASE_URL}/rest/v1/portal_audit_events`, {
    method: "POST",
    headers: serviceHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      project_id: token.project_id,
      token_id: token.id,
      actor_role: role,
      event_type: eventType,
      entity_type: "project_file",
      metadata,
    }),
  }).catch((err) => console.error("audit insert failed", err));
}

async function rateLimited(
  token: PortalToken,
  eventType: string,
  limit: number,
): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const query = new URLSearchParams({
    select: "id",
    project_id: `eq.${token.project_id}`,
    event_type: `eq.${eventType}`,
    created_at: `gt.${since}`,
    limit: String(limit),
  });
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/portal_audit_events?${query}`,
    { headers: serviceHeaders() },
  );
  if (!res.ok) return false; // fail open on audit read errors; auth still gates
  const rows = (await res.json()) as unknown[];
  return rows.length >= limit;
}

function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return cleaned === "" || cleaned === "." || cleaned === ".."
    ? "file"
    : cleaned;
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

// Storage signed-URL endpoints return a relative URL such as
// "/object/sign/client-private/<path>?token=..."; make it absolute.
function absoluteStorageUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SUPABASE_URL}/storage/v1${value.startsWith("/") ? "" : "/"}${value}`;
}

async function handleSignedUpload(
  token: PortalToken,
  role: string,
  payload: Record<string, unknown>,
): Promise<Response> {
  const fileName =
    typeof payload.file_name === "string" ? payload.file_name : "";
  const mimeType =
    typeof payload.mime_type === "string"
      ? payload.mime_type.trim().toLowerCase()
      : "";
  const fileSize =
    typeof payload.file_size === "number" ? payload.file_size : NaN;

  if (fileName.trim() === "" || fileName.length > 300) {
    return errorResponse("validation_error", "file_name is required", 400);
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return errorResponse(
      "validation_error",
      "mime_type is not an allowed file type",
      400,
    );
  }
  if (
    !Number.isInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    return errorResponse(
      "validation_error",
      `file_size must be between 1 and ${MAX_FILE_SIZE} bytes`,
      400,
    );
  }
  if (
    await rateLimited(token, "file_upload_url_created", UPLOAD_LIMIT_PER_HOUR)
  ) {
    return errorResponse(
      "rate_limited",
      "Too many uploads in the last hour; try again later",
      429,
    );
  }

  const path =
    `${token.project_id}/${token.id}/${Date.now()}-${crypto.randomUUID()}-${
      sanitizeFileName(fileName)
    }`;
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/upload/sign/${BUCKET}/${encodePath(path)}`,
    {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ upsert: false }),
    },
  );
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const relative = data.url ?? data.signedURL ?? data.signedUrl;
  if (!res.ok || typeof relative !== "string") {
    console.error("signed upload URL failed", res.status, data);
    return errorResponse("server_error", "Could not create upload URL", 502);
  }
  const signedUrl = absoluteStorageUrl(relative);
  const uploadToken = new URL(signedUrl).searchParams.get("token") ?? undefined;
  await audit(token, role, "file_upload_url_created", {
    path,
    file_name: fileName,
    mime_type: mimeType,
    file_size: fileSize,
  });
  return jsonResponse({
    ok: true,
    path,
    signed_url: signedUrl,
    token: uploadToken,
  });
}

async function handleSignedDownload(
  token: PortalToken,
  role: string,
  payload: Record<string, unknown>,
): Promise<Response> {
  const rawPath =
    typeof payload.path === "string"
      ? payload.path
      : typeof payload.storage_path === "string"
      ? payload.storage_path
      : "";
  const path = rawPath.trim().replace(/^\/+/, "");
  if (
    path === "" ||
    path.length > 1024 ||
    path.includes("..") ||
    path.includes("\\") ||
    !path.startsWith(`${token.project_id}/`) ||
    !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(path)
  ) {
    return errorResponse(
      "validation_error",
      "path must be a storage path inside this project",
      400,
    );
  }
  if (
    await rateLimited(
      token,
      "file_download_url_created",
      DOWNLOAD_LIMIT_PER_HOUR,
    )
  ) {
    return errorResponse(
      "rate_limited",
      "Too many downloads in the last hour; try again later",
      429,
    );
  }

  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/sign/${BUCKET}/${encodePath(path)}`,
    {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: DOWNLOAD_EXPIRES_IN }),
    },
  );
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const relative = data.signedURL ?? data.signedUrl ?? data.url;
  if (!res.ok || typeof relative !== "string") {
    if (res.status === 400 || res.status === 404) {
      return errorResponse("not_found", "File not found", 404);
    }
    console.error("signed download URL failed", res.status, data);
    return errorResponse("server_error", "Could not create download URL", 502);
  }
  await audit(token, role, "file_download_url_created", { path });
  return jsonResponse({
    ok: true,
    path,
    signed_url: absoluteStorageUrl(relative),
    expires_in: DOWNLOAD_EXPIRES_IN,
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (req.method !== "POST") {
    return errorResponse("validation_error", "Method not allowed", 405);
  }
  if (SUPABASE_URL === "" || SERVICE_ROLE_KEY === "") {
    console.error("SUPABASE_URL / service-role key env not configured");
    return errorResponse("server_error", "File service not configured", 500);
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    payload = parsed as Record<string, unknown>;
  } catch {
    return errorResponse("validation_error", "Body must be a JSON object", 400);
  }

  const action = payload.action;
  if (action !== "signed-upload" && action !== "signed-download") {
    return errorResponse(
      "unsupported_action",
      "action must be signed-upload or signed-download",
      400,
    );
  }

  const auth = await authenticate(payload.token, payload.pin);
  if (!auth.ok) return auth.response;

  return action === "signed-upload"
    ? handleSignedUpload(auth.token, auth.role, payload)
    : handleSignedDownload(auth.token, auth.role, payload);
});
