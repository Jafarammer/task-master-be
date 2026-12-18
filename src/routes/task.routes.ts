import Router from "express";
import validationHandler from "../middleware/validationHandler";
import {
  createTaskValidation,
  updateStatusTaskValidation,
  updateTaskValidation,
} from "../validations/task.validate";
import { authToken } from "../middleware/authMiddleware";
import {
  handleCreateTask,
  handleUpdateTask,
  handleGetTask,
  handleSoftDeleteTask,
  handleRestoreTask,
  handleHardDeleteTask,
  handleTaskUpdateStatus,
  handleGetTaskCompleted,
  handleGetTaskPending,
  handleGetDetailTask,
  handleGetTaskTrash,
  handleGetTrashStatistics,
  handleDeleteAllTaskTrash,
} from "../controllers/task.controller";

const router = Router();

router.get("/completed", authToken, handleGetTaskCompleted);
router.get("/pending", authToken, handleGetTaskPending);
router.get("/trash/statistics", authToken, handleGetTrashStatistics);
router.get("/trash", authToken, handleGetTaskTrash);
router.get("/detail/:id", authToken, handleGetDetailTask);
router.get("/", authToken, handleGetTask);

router.delete("/trash/all", authToken, handleDeleteAllTaskTrash);
router.delete("/soft/:id", authToken, handleSoftDeleteTask);
router.delete("/hard/:id", authToken, handleHardDeleteTask);

router.patch("/restore/:id", authToken, handleRestoreTask);
router.patch(
  "/status/:id",
  authToken,
  validationHandler(updateStatusTaskValidation),
  handleTaskUpdateStatus,
);

router.post(
  "/",
  authToken,
  validationHandler(createTaskValidation),
  handleCreateTask,
);
router.put(
  "/:id",
  authToken,
  validationHandler(updateTaskValidation),
  handleUpdateTask,
);

export default router;
