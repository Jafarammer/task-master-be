import { Router } from "express";
import * as tokenController from "../controllers/token.controller";

const router = Router();

router.post("/logout", tokenController.handleLogout);
router.post("/refresh-token", tokenController.handleRefreshToken);

export default router;
