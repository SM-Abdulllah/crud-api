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
  const { cachePath, label = url, metrics } = options;

  if (!cachePath) {
    throw new Error("cachePath is required");
  }

  if (await fileExists(cachePath)) {
    const html = await fs.readFile(cachePath, "utf8");
    const stats = await fs.stat(cachePath);
    console.log(`CACHE HIT ${label} size=${Buffer.byteLength(html)} bytes`);

    if (metrics) {
      metrics.cache_hits += 1;
    }

    return {
      html,
      url,
      fromCache: true,
      size: Buffer.byteLength(html),
      fetchedAt: stats.mtime.toISOString(),
    };
  }

  return fetchLiveHtml(url, {
    cachePath,
    label,
    metrics,
  });
}

async function fetchLiveHtml(url, options) {
  const { cachePath, label, metrics } = options;
  let lastError;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return await fetchLiveHtmlOnce(url, {
        cachePath,
        label,
        metrics,
      });
    } catch (error) {
      lastError = error;

      if (attempt === 2 || !shouldRetry(error)) {
        break;
      }

      console.log(`RETRY ${label} reason=${retryReason(error)}`);
    }
  }

  throw lastError;
}

async function fetchLiveHtmlOnce(url, options) {
  const { cachePath, label, metrics } = options;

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

  if (metrics) {
    metrics.pages_fetched += 1;
  }

  return {
    html,
    url,
    fromCache: false,
    size: Buffer.byteLength(html),
    fetchedAt,
  };
}

function shouldRetry(error) {
  const status = error.details && error.details.status;

  if (status === 403 || status === 404) {
    return false;
  }

  return !status || status >= 500;
}

function retryReason(error) {
  const details = error.details || {};

  if (details.status) {
    return `HTTP ${details.status}`;
  }

  return details.reason || error.message;
}

module.exports = {
  FetchError,
  MIN_DELAY_MS,
  REQUEST_TIMEOUT_MS,
  USER_AGENT,
  fetchHtml,
  shouldRetry,
};
