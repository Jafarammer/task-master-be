import Router from "express";
import {
  handleGetProfile,
  handleUpdateProfile,
  handleUpdateProfilePicture,
} from "../controllers/profile.controller";
import validationHandler from "../middleware/validationHandler";
import { updateProfileValidation } from "../validations/profile.validate";
import { authToken } from "../middleware/authMiddleware";
import uploadMiddleware from "../middleware/upload.middleware";

const router = Router();

router.get("/", authToken, handleGetProfile);
router.patch(
  "/",
  authToken,
  validationHandler(updateProfileValidation),
  handleUpdateProfile,
);
router.patch(
  "/picture",
  authToken,
  uploadMiddleware.single("profilePicture"),
  handleUpdateProfilePicture,
);

export default router;
