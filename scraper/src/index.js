const path = require("node:path");
const { fetchHtml } = require("./fetcher");
const { parseBookPage, parseCataloguePage } = require("./parser");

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
    const { html } = await fetchHtml(book.product_url, {
      cachePath: cachePathForBook(book.product_url),
      label: `detail-${rawRecords.length + 1}`,
    });

    rawRecords.push(
      parseBookPage(
        html,
        book.product_url,
        book.source_page,
        new Date().toISOString()
      )
    );
  }

  return {
    ...discovery,
    rawRecords,
  };
}

async function main() {
  const result = await scrapeRawRecords();

  console.log(`catalogue_pages=${result.cataloguePages.length}`);
  console.log(`discovered=${result.discoveredBooks.length}`);
  console.log(`unique_urls=${result.uniqueBooks.length}`);
  console.log(`detail_pages=${result.rawRecords.length}`);
  console.log(JSON.stringify(result.rawRecords[0], null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

module.exports = {
  cachePathForBook,
  discoverCataloguePages,
  scrapeRawRecords,
};
