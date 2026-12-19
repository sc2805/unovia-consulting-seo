// Publish hooks: ping search engines when an article goes live.
//
// All of these are optional and skipped when not configured:
//   GOOGLE_INDEXING_SA_JSON - service-account JSON (as a string) with
//                             Indexing API access, for the Google Indexing API
//   BING_INDEXNOW_KEY       - IndexNow key; the key file must be served at
//                             /<key>.txt from public/
//   LINKEDIN_ACCESS_TOKEN   - for sharing the post on LinkedIn
//
// Each hook returns { name, status: "ok" | "skipped" | "error", detail }.
import crypto from "node:crypto";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://unovia.in").replace(/\/$/, "");

export function articleUrl(post) {
  return `${SITE}/insights/${post.slug}`;
}

async function googleIndexing(post, env) {
  const raw = env.GOOGLE_INDEXING_SA_JSON;
  if (!raw) return { name: "google-indexing", status: "skipped", detail: "GOOGLE_INDEXING_SA_JSON not set" };
  try {
    const sa = JSON.parse(raw);
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const claim = Buffer.from(JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/indexing",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })).toString("base64url");
    const signature = crypto.createSign("RSA-SHA256").update(`${header}.${claim}`).sign(sa.private_key).toString("base64url");
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claim}.${signature}` }),
    });
    if (!tokenRes.ok) throw new Error(`token HTTP ${tokenRes.status}`);
    const { access_token } = await tokenRes.json();
    const pub = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ url: articleUrl(post), type: post.status === "PUBLISHED" ? "URL_UPDATED" : "URL_UPDATED" }),
    });
    if (!pub.ok) throw new Error(`publish HTTP ${pub.status}`);
    return { name: "google-indexing", status: "ok", detail: articleUrl(post) };
  } catch (err) {
    return { name: "google-indexing", status: "error", detail: String(err.message || err) };
  }
}

async function bingIndexNow(post, env) {
  const key = env.BING_INDEXNOW_KEY;
  if (!key) return { name: "indexnow", status: "skipped", detail: "BING_INDEXNOW_KEY not set" };
  try {
    const url = articleUrl(post);
    const host = new URL(SITE).host;
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${SITE}/${key}.txt`, urlList: [url] }),
    });
    // IndexNow returns 200 or 202 on success
    if (!res.ok && res.status !== 202) throw new Error(`HTTP ${res.status}`);
    return { name: "indexnow", status: "ok", detail: url };
  } catch (err) {
    return { name: "indexnow", status: "error", detail: String(err.message || err) };
  }
}

async function linkedinShare(post, env) {
  const token = env.LINKEDIN_ACCESS_TOKEN;
  const author = env.LINKEDIN_AUTHOR_URN; // e.g. urn:li:organization:12345
  if (!token || !author) {
    return { name: "linkedin", status: "skipped", detail: "LINKEDIN_ACCESS_TOKEN / LINKEDIN_AUTHOR_URN not set" };
  }
  try {
    const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}`, "X-Restli-Protocol-Version": "2.0.0" },
      body: JSON.stringify({
        author,
        lifecycleState: "PUBLISHED",
        specificContent: {
          "com.linkedin.ugc.ShareContent": {
            shareCommentary: { text: `${post.title}\n\n${post.excerpt}` },
            shareMediaCategory: "ARTICLE",
            media: [{ status: "READY", originalUrl: articleUrl(post), title: { text: post.title } }],
          },
        },
        visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { name: "linkedin", status: "ok", detail: post.title };
  } catch (err) {
    return { name: "linkedin", status: "error", detail: String(err.message || err) };
  }
}

/** Run all publish hooks. Never throws; returns results to store on the post. */
export async function pingIndexers(post, env = process.env) {
  const results = await Promise.all([googleIndexing(post, env), bingIndexNow(post, env)]);
  const linkedin = env.LINKEDIN_ACCESS_TOKEN ? await linkedinShare(post, env) : null;
  const out = linkedin ? [...results, linkedin] : results;
  const now = new Date().toISOString();
  return {
    results: out,
    indexed: {
      google: out.find((r) => r.name === "google-indexing")?.status,
      bing: out.find((r) => r.name === "indexnow")?.status,
      linkedin: linkedin?.status,
      pingedAt: now,
    },
  };
}
