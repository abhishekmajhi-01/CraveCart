import express from "express";
import { randomUUID } from "node:crypto";
import { route, fields } from "../utils/fileStore.js";

const router = express.Router();

const missing = {
  message: "Food item not found",
};

// VALIDATE FOOD DETAILS
function foodData(body = {}) {
  const {
    name,
    category,
    description,
    image,
    price,
  } = body;

  if (
    ![name, category, description].every(
      (s) => typeof s === "string" && s.trim()
    ) ||
    !Number.isFinite(Number(price)) ||
    Number(price) <= 0
  ) {
    return null;
  }

  return {
    name: name.trim(),
    category: category.trim(),
    description: description.trim(),
    price: Number(price),
    image:
      (typeof image === "string" && image.trim()) ||
      "/images/food-placeholder.jpg",
  };
}

// READ ALL FOOD ITEMS
router.get(
  "/",
  route(async (req, res, db) => {
    const { category, search } = req.query;

    const filter =
      typeof category === "string" &&
      category &&
      category !== "All"
        ? { category }
        : {};

    let items = await db
      .collection("menu")
      .find(filter, fields)
      .toArray();

    if (typeof search === "string" && search) {
      items = items.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    res.json(items);
  })
);

// READ SINGLE FOOD ITEM
router.get(
  "/:id",
  route(async (req, res, db) => {
    const item = await db.collection("menu").findOne(
      {
        id: req.params.id,
      },
      fields
    );

    if (!item) {
      return res.status(404).json(missing);
    }

    res.json(item);
  })
);

// CREATE FOOD ITEM
router.post(
  "/",
  route(async (req, res, db) => {
    const data = foodData(req.body);

    if (!data) {
      return res.status(400).json({
        message: "Invalid food details",
      });
    }

    const item = {
      id: randomUUID(),
      ...data,
      available: true,
    };

    await db.collection("menu").insertOne({
      ...item,
    });

    res.status(201).json(item);
  })
);

// UPDATE FOOD ITEM
router.put(
  "/:id",
  route(async (req, res, db) => {
    const data = foodData(req.body);

    if (!data) {
      return res.status(400).json({
        message: "Invalid food details",
      });
    }

    data.available = req.body.available !== false;

    const item = await db.collection("menu").findOneAndUpdate(
      {
        id: req.params.id,
      },
      {
        $set: data,
      },
      {
        ...fields,
        returnDocument: "after",
      }
    );

    if (!item) {
      return res.status(404).json(missing);
    }

    res.json(item);
  })
);

// DELETE FOOD ITEM
router.delete(
  "/:id",
  route(async (req, res, db) => {
    const result = await db.collection("menu").deleteOne({
      id: req.params.id,
    });

    if (!result.deletedCount) {
      return res.status(404).json(missing);
    }

    res.json({
      message: "Food item deleted successfully",
    });
  })
);

export default router;