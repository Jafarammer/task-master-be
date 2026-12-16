import { Router } from "express";
import validationHandler from "../middleware/validationHandler";
import {
  registerValidation,
  loginValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} from "../validations/auth.validate";
import {
  handleRegister,
  handleLogin,
  activateAccount,
  reActivateAccount,
  handleChangePassword,
  handleForgotPassword,
  handleResetPassword,
  handleRefreshToken,
  handleLogout,
} from "../controllers/auth.controller";

import { authToken } from "../middleware/authMiddleware";

const router = Router();

router.post("/login", validationHandler(loginValidation), handleLogin);
router.post("/register", validationHandler(registerValidation), handleRegister);
router.post("/logout", handleLogout);
router.post("/refresh-token", handleRefreshToken);

router.get("/activate", activateAccount);
router.get("/reactivate", reActivateAccount);

router.patch(
  "/change-password",
  authToken,
  validationHandler(changePasswordValidation),
  handleChangePassword,
);

router.post(
  "/forgot-password",
  validationHandler(forgotPasswordValidation),
  handleForgotPassword,
);
router.post(
  "/reset-password",
  validationHandler(resetPasswordValidation),
  handleResetPassword,
);

export default router;
