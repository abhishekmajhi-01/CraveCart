import express from "express";
import cors from "cors";
import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

const app = express();

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// MIDDLEWARE
app.use(express.json());

// HEALTH CHECK
app.get("/", (req, res) => {
  res.send("CraveCart API is running 🍔");
});

// API ROUTES
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: "Something went wrong on the server.",
  });
});

// SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`CraveCart API running at http://localhost:${PORT}`);
});

// VERCEL EXPORT
export default app;