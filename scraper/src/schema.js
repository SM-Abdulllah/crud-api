const { z } = require("zod");

const ratingTexts = ["One", "Two", "Three", "Four", "Five"];

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isIsoDateTime(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

const httpsUrl = z.string().url().refine(isHttpsUrl, {
  message: "Expected an absolute HTTPS URL",
});

const bookSchema = z.object({
  title: z.string().trim().min(1),
  product_url: httpsUrl,
  price_text: z.string().trim().min(1),
  price_gbp: z.number().finite().nonnegative(),
  availability_text: z.string(),
  rating_text: z.enum(ratingTexts),
  description: z.string().nullable(),
  source_page: httpsUrl,
  fetched_at: z.string().refine(isIsoDateTime, {
    message: "Expected an ISO-8601 datetime string",
  }),
});

module.exports = {
  bookSchema,
  ratingTexts,
};
