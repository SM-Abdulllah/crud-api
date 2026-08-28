# W5 A9 - The Polite Scraper

This folder contains the Week 5 scraper assignment. It is isolated from the existing Task API work in the repository.

## Requirements

- Node.js 20+
- npm

## Install

From this folder:

```bash
npm install
```

## Run

From this folder:

```bash
npm start
```

The command processes exactly the first 3 Books to Scrape catalogue pages, writes `output/books.json`, writes `output/errors.json`, and writes `output/run-report.json`.

## Target classification

Target:
Books to Scrape

Purpose:
educational scraping practice

Scope:
exactly the first 3 catalogue pages

Expected discovery:
60 books

Data collected:
- title
- product URL
- price
- availability
- rating
- description
- source catalogue page
- fetch timestamp

Robots.txt result:
no robots file found

The target is appropriate for this assignment because ToScrape describes its sites as public sandbox environments for learning web scraping, and the Books to Scrape catalogue identifies itself as a sandbox made for scraping practice. The missing robots file is not treated as permission by itself.

I will not reuse this code on another site without checking its rules and terms first.

## Pipeline

```text
Classify
  |
  v
Fetch
  |
  v
Cache
  |
  v
Discover
  |
  v
Extract
  |
  v
Normalize
  |
  v
Validate
  |
  v
Store
  |
  v
Report
```

## Record schema

Stored records have this shape:

```json
{
  "title": "A Light in the Attic",
  "product_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "price_text": "£51.77",
  "price_gbp": 51.77,
  "availability_text": "In stock (22 available)",
  "rating_text": "Three",
  "description": "Book description text or null",
  "source_page": "https://books.toscrape.com/catalogue/page-1.html",
  "fetched_at": "2026-08-28T07:39:12.212Z"
}
```

`description` may be `null` when the product page does not include one.

Every record is checked with a Zod schema before it is stored. Invalid records go to `output/errors.json` with a reason and do not enter `output/books.json`.

## Politeness rules

1. The scraper targets only the Books to Scrape practice sandbox.
2. The target was classified before scraping logic was added.
3. `robots.txt` was checked and returned `no robots file found`.
4. Every real request sends `FlyRankInternship-A9/1.0 (+https://github.com/SM-Abdulllah/crud-api)`.
5. Every real request uses an AbortController timeout.
6. Only HTTP `200` responses are parsed as HTML.
7. The scraper waits at least 600ms between real requests.
8. Cached HTML is reused during development and reruns.
9. Pages are processed sequentially, not in a large parallel batch.
10. HTTP `403` is not retried.
11. HTTP `404` is not retried.
12. Timeout, network, and HTTP `5xx` failures retry exactly once.

## Failure handling

Each detail page is processed independently. If one page fails, it is recorded in the run report, skipped, and the remaining pages continue.

The deliberate broken-page checkpoint uses one made-up URL:

```text
https://books.toscrape.com/catalogue/a9-fake-broken-book/index.html
```

That test completed normally with 60 valid records, no stored fake record, and `failed_pages: 1`.

## Run report evidence

This is a real `output/run-report.json` from a cache rerun after a clean network run:

```json
{
  "start_time": "2026-08-28T07:40:20.132Z",
  "end_time": "2026-08-28T07:40:20.772Z",
  "duration_ms": 640,
  "pages_fetched": 0,
  "cache_hits": 63,
  "valid_records": 60,
  "invalid_records": 0,
  "failed_pages": 0,
  "catalogue_pages": 3,
  "discovered": 60,
  "unique_urls": 60,
  "detail_pages": 60,
  "failed_page_details": []
}
```

The clean run immediately before this fetched 63 pages from the network: 3 catalogue pages and 60 detail pages.

## Why no browser

The core assignment did not need Playwright or another browser because all required book data is already present in the HTML returned directly by the server. Plain HTTP fetch is simpler, faster, and cheaper for this target.

## Limitation

The scraper depends on Books to Scrape's current HTML structure. If the site changes its CSS classes or product markup, the selectors may need to be updated.

## Ethics note

Prefer an official API when one exists. Do not bypass authentication, paywalls, technical blocks, rate limits, or site rules. Collect only the fields needed for the task, identify the scraper clearly, and avoid unnecessary traffic.
