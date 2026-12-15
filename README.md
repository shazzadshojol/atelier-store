# Atelier

A React storefront for a curated collection of everyday objects. The current release includes category and price filters, product details, search and sorting, saved items, and a shopping bag with quantity controls saved in the browser and synchronized between open tabs. Product content and imagery are sample material; checkout and order processing are planned for a later release.

## Development

Install dependencies with `npm install`, then start the local server with `npm run dev`. Create a production build with `npm run build`.

## Stack

React, Vite, and CSS.

## Catalog

Product data lives in `src/data/catalog.js`. Categories are derived from that catalog so the filter stays in sync with the available products.

Each product has a stable numeric ID, name, category, description, USD price, background color, and image URL. Keep IDs unchanged when editing products: saved items and bag contents reference them in browser storage. Prices should have at most two decimal places. If an image is missing or cannot load, the storefront displays a product placeholder.
