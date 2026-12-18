import { Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import * as taskService from "../services/task.service";
import parseQueryParams from "../helpers/query.helper";

export const handleCreateTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const body = req.body;

    const result = await taskService.createTask(id as string, body);
    const { data, ...response } = result;
    return res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

export const handleUpdateTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id as string;
    const id = req.params.id;
    const body = req.body;

    const result = await taskService.updateTask(userId, id, body);
    const { data, ...response } = result;

    return res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};

export const handleGetTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const params = parseQueryParams(req.query);

    const result = await taskService.getTask(id as string, params);

    const { data, ...response } = result;

    return res.status(200).json({
      ...response,
      data: data?.tasks,
      metaData: data?.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetTaskCompleted = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const params = parseQueryParams(req.params);

    const result = await taskService.getTaskCompleted(id as string, params);
    const { data, ...response } = result;

    return res.status(200).json({
      ...response,
      data: data?.tasks,
      metaData: data?.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetTaskPending = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req?.user?.id;
    const params = parseQueryParams(req.params);

    const result = await taskService.getTaskPending(id as string, params);
    const { data, ...response } = result;

    return res.status(200).json({
      ...response,
      data: data?.tasks,
      metaData: data?.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const handleSoftDeleteTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const taskId = req.params.id;

    const result = await taskService.softDeleteTask(userId as string, taskId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleHardDeleteTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const taskId = req.params.id;

    const result = await taskService.hardDeleteTask(userId as string, taskId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleRestoreTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const taskId = req.params.id;

    const result = await taskService.restoreTask(userId as string, taskId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleTaskUpdateStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const id = req.params.id;
    const body = req.body;

    const result = await taskService.updateTaskStatus(
      userId as string,
      id,
      body,
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleGetDetailTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const taskId = req.params.id;

    const result = await taskService.taskDetail(userId as string, taskId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleGetTaskTrash = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;
    const params = parseQueryParams(req.query);

    const result = await taskService.getTaskTrash(userId as string, params);
    const { data, ...response } = result;

    return res.status(200).json({
      ...response,
      data: data?.tasks,
      metaData: data?.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetTrashStatistics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req?.user?.id;

    const result = await taskService.getTrashStatistics(userId as string);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const handleDeleteAllTaskTrash = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const uesrId = req?.user?.id;

    const result = await taskService.deleteAllTaskTrash(uesrId as string);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
