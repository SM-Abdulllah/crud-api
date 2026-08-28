const path = require("node:path");
const { fetchHtml } = require("./fetcher");

const firstCataloguePage = "https://books.toscrape.com/catalogue/page-1.html";

async function main() {
  await fetchHtml(firstCataloguePage, {
    cachePath: path.join("cache", "catalogue-page-1.html"),
    label: "catalogue-page-1",
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
