const { sequelize, Customer, Product, Order, OrderItem } = require("../models");

// POST /api/orders
const createOrder = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { customerId, items } = req.body;

    // Validate request body
    if (!customerId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "customerId is required",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "items must be a non-empty array",
      });
    }

    // Validate each item has required fields
    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message:
            "Each item must have a valid productId and quantity (minimum 1)",
        });
      }
      if (!Number.isInteger(item.quantity)) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "Quantity must be a whole number",
        });
      }
    }

    // Check for duplicate product IDs in items
    const productIds = items.map((item) => item.productId);
    const uniqueProductIds = new Set(productIds);
    if (uniqueProductIds.size !== productIds.length) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Duplicate product IDs are not allowed in a single order",
      });
    }

    // Verify customer exists
    const customer = await Customer.findByPk(customerId, { transaction });
    if (!customer) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Fetch all products and validate stock (with row-level locking)
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
      const product = await Product.findByPk(item.productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!product) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: `Product with ID ${item.productId} not found`,
        });
      }

      if (product.stock < item.quantity) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`,
        });
      }

      const unitPrice = parseFloat(product.price);
      const itemTotal = unitPrice * item.quantity;
      totalAmount += itemTotal;

      orderItemsData.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        totalPrice: itemTotal,
      });

      // Deduct stock
      await product.update(
        { stock: product.stock - item.quantity },
        { transaction }
      );
    }

    // Create order
    const order = await Order.create(
      {
        customerId,
        totalAmount: totalAmount.toFixed(2),
        status: "confirmed",
      },
      { transaction }
    );

    // Create order items
    const orderItems = await OrderItem.bulkCreate(
      orderItemsData.map((item) => ({
        ...item,
        orderId: order.id,
      })),
      { transaction }
    );

    await transaction.commit();

    // Fetch the complete order with associations
    const completeOrder = await Order.findByPk(order.id, {
      include: [
        { model: Customer, as: "customer" },
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }],
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: completeOrder,
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [
        { model: Customer, as: "customer" },
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// PATCH /api/orders/:id/cancel
const cancelOrder = async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { id } = req.params;

    const order = await Order.findByPk(id, {
      include: [{ model: OrderItem, as: "items" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!order) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.status === "cancelled") {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Order is already cancelled",
      });
    }

    // Restore stock for each order item
    for (const item of order.items) {
      const product = await Product.findByPk(item.productId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (product) {
        await product.update(
          { stock: product.stock + item.quantity },
          { transaction }
        );
      }
    }

    // Update order status
    await order.update({ status: "cancelled" }, { transaction });

    await transaction.commit();

    // Fetch updated order with associations
    const updatedOrder = await Order.findByPk(id, {
      include: [
        { model: Customer, as: "customer" },
        {
          model: OrderItem,
          as: "items",
          include: [{ model: Product, as: "product" }],
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      data: updatedOrder,
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = { createOrder, getOrderById, cancelOrder };
