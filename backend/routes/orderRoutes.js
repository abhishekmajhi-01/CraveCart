import express from "express";
import { randomUUID } from "node:crypto";
import { route, fields } from "../utils/fileStore.js";

const router = express.Router();

const missing = {
  message: "Order not found",
};

const statuses = [
  "Received",
  "Preparing",
  "Out for delivery",
  "Delivered",
  "Cancelled",
];

// READ ALL ORDERS
router.get(
  "/",
  route(async (req, res, db) => {
    const orders = await db
      .collection("orders")
      .find({}, fields)
      .sort({ createdAt: -1 })
      .toArray();

    res.json(orders);
  })
);

// READ SINGLE ORDER
router.get(
  "/:id",
  route(async (req, res, db) => {
    const order = await db.collection("orders").findOne(
      {
        id: req.params.id,
      },
      fields
    );

    if (!order) {
      return res.status(404).json(missing);
    }

    res.json(order);
  })
);

// CREATE ORDER
router.post(
  "/",
  route(async (req, res, db) => {
    const {
      customerName,
      address,
      phone,
      items,
    } = req.body || {};

    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      typeof address !== "string" ||
      !address.trim() ||
      typeof phone !== "string" ||
      !/^[0-9]{10}$/.test(phone) ||
      !Array.isArray(items) ||
      !items.length ||
      items.some((item) => typeof item?.foodId !== "string")
    ) {
      return res.status(400).json({
        message: "Invalid customer details or cart",
      });
    }

    // FETCH AVAILABLE FOOD ITEMS
    const menu = await db
      .collection("menu")
      .find({
        id: {
          $in: items.map((item) => item.foodId),
        },
        available: true,
      })
      .toArray();

    const orderItems = [];

    for (const item of items) {
      const food = menu.find(
        (f) => f.id === item.foodId
      );

      const quantity = Number(item.quantity);

      if (
        !food ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        return res.status(400).json({
          message: "Invalid cart items",
        });
      }

      orderItems.push({
        foodId: food.id,
        name: food.name,
        price: food.price,
        quantity,
        image:
          food.image || "/images/food-placeholder.jpg",
      });
    }

    // CREATE NEW ORDER
    const order = {
      id: randomUUID(),
      customerName: customerName.trim(),
      address: address.trim(),
      phone,
      items: orderItems,

      total: orderItems.reduce(
        (sum, i) => sum + i.price * i.quantity,
        0
      ),

      status: "Received",
      createdAt: new Date().toISOString(),
    };

    // SAVE ORDER TO MONGODB
    await db.collection("orders").insertOne({
      ...order,
    });

    res.status(201).json(order);
  })
);

// UPDATE ORDER STATUS
router.patch(
  "/:id/status",
  route(async (req, res, db) => {
    const status = req.body?.status;

    if (!statuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await db
      .collection("orders")
      .findOneAndUpdate(
        {
          id: req.params.id,
        },
        {
          $set: {
            status,
          },
        },
        {
          ...fields,
          returnDocument: "after",
        }
      );

    if (!order) {
      return res.status(404).json(missing);
    }

    res.json(order);
  })
);

// DELETE ORDER
router.delete(
  "/:id",
  route(async (req, res, db) => {
    const result = await db.collection("orders").deleteOne({
      id: req.params.id,
    });

    if (!result.deletedCount) {
      return res.status(404).json(missing);
    }

    res.json({
      message: "Order deleted successfully",
    });
  })
);

export default router;