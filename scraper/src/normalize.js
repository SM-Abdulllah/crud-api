function normalizePrice(priceText) {
  const numericText = priceText.replace(/[^\d.]/g, "");
  const price = Number(numericText);

  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`Invalid price: ${priceText}`);
  }

  return price;
}

function normalizeBookRecord(rawRecord) {
  return {
    title: rawRecord.title,
    product_url: rawRecord.product_url,
    price_text: rawRecord.price_text,
    price_gbp: normalizePrice(rawRecord.price_text),
    availability_text: rawRecord.availability_text,
    rating_text: rawRecord.rating_text,
    description: rawRecord.description,
    source_page: rawRecord.source_page,
    fetched_at: rawRecord.fetched_at,
  };
}

module.exports = {
  normalizeBookRecord,
  normalizePrice,
};
