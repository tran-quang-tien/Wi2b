import { createHmac, timingSafeEqual } from "node:crypto";

import { AppError } from "~/lib/errors/app-error";

const STANDALONE_EDITOR_TOKEN_VERSION = 1;
const STANDALONE_EDITOR_TOKEN_TTL_MS = 1000 * 60 * 60 * 8;

type StandaloneEditorTokenPayload = {
  exp: number;
  formId: string;
  shop: string;
  v: number;
};

function getStandaloneEditorTokenSecret() {
  const secret = process.env.SHOPIFY_API_SECRET;

  if (!secret) {
    throw new AppError(
      "Missing standalone editor token secret",
      "STANDALONE_EDITOR_SECRET_MISSING",
      500,
    );
  }

  return secret;
}

function toBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signStandaloneEditorPayload(encodedPayload: string) {
  return createHmac("sha256", getStandaloneEditorTokenSecret())
    .update(encodedPayload)
    .digest("base64url");
}

/**
 * Creates a signed standalone editor token for the fullscreen editor route.
 * The token carries only the shop + form identifier + expiry window.
 * It lets the top-level route reuse existing form services without using
 * embedded App Bridge admin auth on that standalone page.
 */
export function createStandaloneEditorToken(input: {
  formId: string;
  shop: string;
}) {
  const payload: StandaloneEditorTokenPayload = {
    exp: Date.now() + STANDALONE_EDITOR_TOKEN_TTL_MS,
    formId: input.formId,
    shop: input.shop,
    v: STANDALONE_EDITOR_TOKEN_VERSION,
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = signStandaloneEditorPayload(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies that the fullscreen editor token is intact, unexpired, and scoped
 * to the exact form id being requested.
 */
export function verifyStandaloneEditorToken(input: {
  expectedFormId: string;
  token: string | null;
}) {
  if (!input.token) {
    throw new Response("Editor token is required", { status: 401 });
  }

  const [encodedPayload, providedSignature] = input.token.split(".");

  if (!encodedPayload || !providedSignature) {
    throw new Response("Invalid editor token", { status: 401 });
  }

  const expectedSignature = signStandaloneEditorPayload(encodedPayload);
  const providedSignatureBuffer = Buffer.from(providedSignature);
  const expectedSignatureBuffer = Buffer.from(expectedSignature);

  if (
    providedSignatureBuffer.length !== expectedSignatureBuffer.length ||
    !timingSafeEqual(providedSignatureBuffer, expectedSignatureBuffer)
  ) {
    throw new Response("Invalid editor token", { status: 401 });
  }

  let payload: StandaloneEditorTokenPayload;

  try {
    payload = JSON.parse(
      fromBase64Url(encodedPayload),
    ) as StandaloneEditorTokenPayload;
  } catch {
    throw new Response("Invalid editor token payload", { status: 401 });
  }

  if (
    payload.v !== STANDALONE_EDITOR_TOKEN_VERSION ||
    !payload.shop ||
    !payload.formId ||
    payload.formId !== input.expectedFormId
  ) {
    throw new Response("Invalid editor token scope", { status: 403 });
  }

  if (payload.exp <= Date.now()) {
    throw new Response("Editor link expired", { status: 401 });
  }

  return payload;
}

export function buildStandaloneEditorUrl(input: {
  formId: string;
  helper?: boolean;
  origin: string;
  shop: string;
}) {
  const token = createStandaloneEditorToken({
    formId: input.formId,
    shop: input.shop,
  });
  const url = new URL(`/editor/${input.formId}`, input.origin);

  url.searchParams.set("token", token);

  if (input.helper) {
    url.searchParams.set("helper", "1");
  }

  return url.toString();
}
