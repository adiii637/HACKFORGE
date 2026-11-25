import { Router } from "express";
import { config } from "../config/env.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: config.serviceName,
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

export default router;
