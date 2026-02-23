const express = require("express");
const router = express.Router();
const { createOrder, getOrderById, cancelOrder } = require("../controllers/orderController");

// POST /api/orders - Create a new order
router.post("/", createOrder);

// GET /api/orders/:id - Get order details by ID
router.get("/:id", getOrderById);

// PATCH /api/orders/:id/cancel - Cancel an order
router.patch("/:id/cancel", cancelOrder);

module.exports = router;
