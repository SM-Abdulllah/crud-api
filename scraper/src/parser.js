const cheerio = require("cheerio");

function parseCataloguePage(html, pageUrl) {
  const $ = cheerio.load(html);
  const books = [];

  $("article.product_pod h3 a").each((_, element) => {
    const href = $(element).attr("href");

    if (!href) {
      return;
    }

    books.push({
      product_url: new URL(href, pageUrl).href,
      source_page: pageUrl,
    });
  });

  const nextHref = $(".pager .next a").attr("href");
  const nextPageUrl = nextHref ? new URL(nextHref, pageUrl).href : null;

  return {
    books,
    nextPageUrl,
  };
}

module.exports = {
  parseCataloguePage,
};
