const fs = require("node:fs/promises");
const path = require("node:path");

const USER_AGENT =
  "FlyRankInternship-A9/1.0 (+https://github.com/SM-Abdulllah/crud-api)";
const REQUEST_TIMEOUT_MS = 9000;
const MIN_DELAY_MS = 600;

let lastRequestFinishedAt = 0;

class FetchError extends Error {
  constructor(message, details) {
    super(message);
    this.name = "FetchError";
    this.details = details;
  }
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitBeforeLiveRequest() {
  if (!lastRequestFinishedAt) {
    return;
  }

  const elapsed = Date.now() - lastRequestFinishedAt;
  const waitMs = Math.max(0, MIN_DELAY_MS - elapsed);

  if (waitMs > 0) {
    await sleep(waitMs);
  }
}

async function fetchHtml(url, options) {
  const { cachePath, label = url } = options;

  if (!cachePath) {
    throw new Error("cachePath is required");
  }

  if (await fileExists(cachePath)) {
    const html = await fs.readFile(cachePath, "utf8");
    const stats = await fs.stat(cachePath);
    console.log(`CACHE HIT ${label} size=${Buffer.byteLength(html)} bytes`);
    return {
      html,
      url,
      fromCache: true,
      size: Buffer.byteLength(html),
      fetchedAt: stats.mtime.toISOString(),
    };
  }

  await waitBeforeLiveRequest();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;

  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
      },
      signal: controller.signal,
    });
  } catch (error) {
    throw new FetchError(`Failed to fetch ${url}: ${error.message}`, {
      url,
      reason: error.name === "AbortError" ? "timeout" : error.message,
    });
  } finally {
    clearTimeout(timeout);
    lastRequestFinishedAt = Date.now();
  }

  if (response.status !== 200) {
    throw new FetchError(`Failed to fetch ${url}: HTTP ${response.status}`, {
      url,
      status: response.status,
      reason: response.statusText,
    });
  }

  const html = await response.text();
  const fetchedAt = new Date().toISOString();
  await fs.mkdir(path.dirname(cachePath), { recursive: true });
  await fs.writeFile(cachePath, html, "utf8");

  console.log(`FETCH ${label} status=200 size=${Buffer.byteLength(html)} bytes`);

  return {
    html,
    url,
    fromCache: false,
    size: Buffer.byteLength(html),
    fetchedAt,
  };
}

module.exports = {
  FetchError,
  MIN_DELAY_MS,
  REQUEST_TIMEOUT_MS,
  USER_AGENT,
  fetchHtml,
};
