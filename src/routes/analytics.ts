import { Router } from "express";
import { getCitiesAnalytics, getCityAnalytics } from "../controllers/analytics";

const router = Router();

router.post("/cities", getCitiesAnalytics);
router.get("/city/:name", getCityAnalytics);

export default router;
