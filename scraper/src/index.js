const path = require("node:path");
const fs = require("node:fs/promises");
const { fetchHtml } = require("./fetcher");
const { normalizeBookRecord } = require("./normalize");
const { parseBookPage, parseCataloguePage } = require("./parser");
const { bookSchema } = require("./schema");

const firstCataloguePage = "https://books.toscrape.com/catalogue/page-1.html";

function cachePathForBook(productUrl) {
  const url = new URL(productUrl);
  const safeName = url.pathname
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  return path.join("cache", `detail-${safeName}.html`);
}

async function discoverCataloguePages() {
  const cataloguePages = [];
  const discoveredBooks = [];
  let pageUrl = firstCataloguePage;

  for (let pageNumber = 1; pageNumber <= 3; pageNumber += 1) {
    const { html } = await fetchHtml(pageUrl, {
      cachePath: path.join("cache", `catalogue-page-${pageNumber}.html`),
      label: `catalogue-page-${pageNumber}`,
    });

    cataloguePages.push(pageUrl);

    const parsedPage = parseCataloguePage(html, pageUrl);
    discoveredBooks.push(...parsedPage.books);
    pageUrl = parsedPage.nextPageUrl;

    if (!pageUrl && pageNumber < 3) {
      throw new Error(`Missing next catalogue link after page ${pageNumber}`);
    }
  }

  const seenUrls = new Set();
  const uniqueBooks = [];

  for (const book of discoveredBooks) {
    if (seenUrls.has(book.product_url)) {
      continue;
    }

    seenUrls.add(book.product_url);
    uniqueBooks.push(book);
  }

  return {
    cataloguePages,
    discoveredBooks,
    uniqueBooks,
  };
}

async function scrapeRawRecords() {
  const discovery = await discoverCataloguePages();
  const rawRecords = [];

  for (const book of discovery.uniqueBooks) {
    const { fetchedAt, html } = await fetchHtml(book.product_url, {
      cachePath: cachePathForBook(book.product_url),
      label: `detail-${rawRecords.length + 1}`,
    });

    rawRecords.push(
      parseBookPage(html, book.product_url, book.source_page, fetchedAt)
    );
  }

  return {
    ...discovery,
    rawRecords,
  };
}

function validateRecords(rawRecords) {
  const validRecords = [];
  const errors = [];
  const seenUrls = new Set();

  for (const rawRecord of rawRecords) {
    try {
      const normalizedRecord = normalizeBookRecord(rawRecord);
      const validation = bookSchema.safeParse(normalizedRecord);

      if (!validation.success) {
        errors.push({
          product_url: rawRecord.product_url,
          reason: "schema validation failed",
          issues: validation.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
        continue;
      }

      if (seenUrls.has(validation.data.product_url)) {
        continue;
      }

      seenUrls.add(validation.data.product_url);
      validRecords.push(validation.data);
    } catch (error) {
      errors.push({
        product_url: rawRecord.product_url,
        reason: error.message,
        issues: [],
      });
    }
  }

  return {
    validRecords,
    errors,
  };
}

async function writeJson(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

async function writeOutputs(validRecords, errors) {
  await writeJson(path.join("output", "books.json"), validRecords);
  await writeJson(path.join("output", "errors.json"), errors);
}

async function main() {
  const result = await scrapeRawRecords();
  const { validRecords, errors } = validateRecords(result.rawRecords);
  await writeOutputs(validRecords, errors);

  console.log(`catalogue_pages=${result.cataloguePages.length}`);
  console.log(`discovered=${result.discoveredBooks.length}`);
  console.log(`unique_urls=${result.uniqueBooks.length}`);
  console.log(`detail_pages=${result.rawRecords.length}`);
  console.log(JSON.stringify(result.rawRecords[0], null, 2));
  console.log(`valid_records=${validRecords.length}`);
  console.log(`invalid_records=${errors.length}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

module.exports = {
  cachePathForBook,
  discoverCataloguePages,
  scrapeRawRecords,
  validateRecords,
  writeOutputs,
};
