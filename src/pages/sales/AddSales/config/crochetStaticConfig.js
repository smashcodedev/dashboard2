// config/crochetStaticCosting.js

// Acts as one more "effective from" entry in costingConfig — same shape
// Inventory-derived entries have (effectiveFrom, products: {name: cost}, designCost),
// so this just adds two more top-level maps: labourCost and packingCost,
// each keyed by product name (since they vary per crochet item, unlike
// designCost which was one flat number for all mugs).
export const CROCHET_STATIC_CONFIG = {
  effectiveFrom: new Date(2000, 0, 1), // always "in effect" — no real date-based versioning yet
  products: {
    "Crochet shoulder bag": 790,
    "Crochet ruffle bag": 900,
    "Crochet mesh bag": 850,
    "Crochet rose flower bag": 500,
    "Crochet gajras": 250,
    "Crochet keyrings": 60,
  },
  labourCost: {
    "Crochet shoulder bag": 250,
    "Crochet ruffle bag": 250,
    "Crochet mesh bag": 250,
    "Crochet rose flower bag": 250,
    "Crochet gajras": 200,
    "Crochet keyrings": 100,
  },
  packingCost: {
    "Crochet shoulder bag": 25,
    "Crochet ruffle bag": 25,
    "Crochet mesh bag": 25,
    "Crochet rose flower bag": 15,
    "Crochet gajras": 15,
    "Crochet keyrings": 15,
  },
};