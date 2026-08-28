const cheerio = require("cheerio");

const ratingTexts = ["One", "Two", "Three", "Four", "Five"];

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
  parseBookPage,
};

function parseBookPage(html, productUrl, sourcePage, fetchedAt) {
  const $ = cheerio.load(html);
  const productMain = $(".product_main");
  const ratingClass = productMain.find("p.star-rating").attr("class") || "";
  const ratingText =
    ratingTexts.find((rating) => ratingClass.split(/\s+/).includes(rating)) ||
    "";
  const descriptionText = $("#product_description").next("p").text().trim();

  return {
    title: productMain.find("h1").text().trim(),
    product_url: productUrl,
    price_text: productMain.find(".price_color").first().text().trim(),
    availability_text: productMain
      .find(".availability")
      .first()
      .text()
      .replace(/\s+/g, " ")
      .trim(),
    rating_text: ratingText,
    description: descriptionText || null,
    source_page: sourcePage,
    fetched_at: fetchedAt,
  };
}
