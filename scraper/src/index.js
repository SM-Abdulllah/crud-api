const path = require("node:path");
const { fetchHtml } = require("./fetcher");
const { parseCataloguePage } = require("./parser");

const firstCataloguePage = "https://books.toscrape.com/catalogue/page-1.html";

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

async function main() {
  const discovery = await discoverCataloguePages();

  console.log(`catalogue_pages=${discovery.cataloguePages.length}`);
  console.log(`discovered=${discovery.discoveredBooks.length}`);
  console.log(`unique_urls=${discovery.uniqueBooks.length}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

module.exports = {
  discoverCataloguePages,
};
