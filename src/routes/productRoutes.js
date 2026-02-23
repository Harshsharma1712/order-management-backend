const express = require("express");
const router = express.Router();
const { createProduct, getProducts } = require("../controllers/productController");

// POST /api/products - Create a new product
router.post("/", createProduct);

// GET /api/products - Fetch all products
router.get("/", getProducts);

module.exports = router;
