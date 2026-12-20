import { IServiceParams } from "../interfaces/common.interface";
import {
  ITaskPayload,
  IUpdateStatusTaskPayload,
  IResultDataTask,
  IResultMetaDataTask,
  IResultDataTrashStatistics,
  IPayloadRepository,
} from "../interfaces/task.interface";
import validationId from "../helpers/validationId.helper";
import getPagination from "../helpers/pagination.helper";
import {
  calculateTaskSize,
  validateUserStorage,
  MAX_USER_STORAGE,
  formatBytes,
} from "../helpers/storage.helper";
import expiredTask from "../helpers/expiredTask.helper";
import appError from "../utils/appError";
import { responseSuccess, IResponseSucess } from "../utils/appSuccess";
import taskRepository from "../repositories/task.repository";

export const createTask = async (
  id: string,
  data: ITaskPayload,
): Promise<IResponseSucess<IResultDataTask>> => {
  try {
    const validatedId = validationId(id);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const taskSize = calculateTaskSize({
      title: data.title,
      description: data.description,
    });

    const storageValidation = await validateUserStorage(
      validatedId.value,
      taskSize,
    );
    if (!storageValidation.valid) {
      throw appError("Storage limit exceeded. Maximum storage is 5 MB", 400);
    }

    const insertNewData: IPayloadRepository = {
      ...data,
      userId: validatedId.value,
      size: taskSize,
    };

    const newTask = await taskRepository.insertTask(insertNewData);

    const payload = {
      id: newTask.id,
      title: newTask.title,
      description: newTask.description,
      startDate: newTask.start_date?.toISOString().split("T")[0] ?? null,
      endDate: newTask.end_date?.toISOString().split("T")[0] ?? null,
      priority: newTask.priority,
      isCompleted: newTask.is_completed,
    };

    return responseSuccess("Create task successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const updateTask = async (
  user_id: string,
  id: string,
  data: ITaskPayload,
): Promise<IResponseSucess<IResultDataTask>> => {
  try {
    const validatedTaskId = validationId(id);

    if (!validatedTaskId.valid) {
      throw appError(validatedTaskId.message, 400);
    }

    const validatedUserId = validationId(user_id);

    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const task = await taskRepository.findOneTask(
      validatedTaskId.value,
      validatedUserId.value,
      false,
    );

    if (!task) {
      throw appError("Task not found", 404);
    }

    const oldTaskSize = task.size;
    const newTaskSize = calculateTaskSize({
      title: data.title,
      description: data.description,
    });

    const storageValidation = await validateUserStorage(
      validatedUserId.value,
      newTaskSize,
      oldTaskSize,
    );

    if (!storageValidation.valid) {
      throw appError("Storage limit exceeded. Maximum storage is 5 MB", 400);
    }

    const dataUpdate: IPayloadRepository = {
      ...data,
      userId: validatedUserId.value,
      taskId: validatedTaskId.value,
      size: newTaskSize,
    };

    const updatePayload =
      await taskRepository.updateTaskByIdAndUserId(dataUpdate);

    if (!updatePayload) {
      throw appError("Task not found", 404);
    }

    const payload = {
      id: id,
      title: updatePayload.title,
      description: updatePayload.description,
      startDate: updatePayload.start_date?.toISOString().split("T")[0] ?? null,
      endDate: updatePayload.end_date?.toISOString().split("T")[0] ?? null,
      priority: updatePayload.priority as "low" | "medium" | "high",
      isCompleted: updatePayload.is_completed,
    };

    return responseSuccess("Update task successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const getTask = async (
  user_id: string,
  params: IServiceParams,
): Promise<
  IResponseSucess<{
    tasks: IResultDataTask[];
    pagination: IResultMetaDataTask;
  }>
> => {
  try {
    const validatedUserId = validationId(user_id);

    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const pagination = getPagination(params);

    const dataParams = {
      query: params.query,
      skip: pagination.skip,
      limit: pagination.limit,
      sort: pagination.sort,
    };

    const result = await taskRepository.findTasksByUserId(
      validatedUserId.value,
      dataParams,
      "all",
    );

    const payload = {
      tasks: result.tasks.map((task) => ({
        id: task._id,
        title: task.title,
        description: task.description,
        startDate: task.start_date?.toISOString().split("T")[0] ?? null,
        endDate: task.end_date?.toISOString().split("T")[0] ?? null,
        priority: task.priority as "low" | "medium" | "high",
        isCompleted: task.is_completed,
        isExpired: task.end_date
          ? expiredTask(task.end_date, task.is_completed)
          : null,
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / pagination.limit),
      },
    };

    return responseSuccess("Get task successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const softDeleteTask = async (
  userId: string,
  taskId: string,
): Promise<IResponseSucess> => {
  try {
    const validationUserId = validationId(userId);
    if (!validationUserId.valid) {
      throw appError(validationUserId.message, 400);
    }

    const validationTaskId = validationId(taskId);
    if (!validationTaskId.valid) {
      throw appError(validationTaskId.message, 400);
    }

    const isDeleted = await taskRepository.softDeleteTask(
      validationTaskId.value,
      validationUserId.value,
    );

    if (!isDeleted) {
      throw appError("Task not found or already deleted", 404);
    }

    return responseSuccess("Task moved to trash successfully");
  } catch (error) {
    throw error;
  }
};

export const hardDeleteTask = async (
  userId: string,
  taskId: string,
): Promise<IResponseSucess> => {
  try {
    const validatedUserId = validationId(userId);
    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const validatedTaskId = validationId(taskId);
    if (!validatedTaskId.valid) {
      throw appError(validatedTaskId.message, 400);
    }

    const isDeleted = await taskRepository.hardDeleteOne(
      validatedTaskId.value,
      validatedUserId.value,
    );

    if (!isDeleted) {
      throw appError("Task not found or not in trash", 404);
    }

    return responseSuccess("Task deleted successfully");
  } catch (error) {
    throw error;
  }
};

export const restoreTask = async (
  userId: string,
  taskId: string,
): Promise<IResponseSucess> => {
  try {
    const validatedUserId = validationId(userId);
    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const validatedTaskId = validationId(taskId);
    if (!validatedTaskId.valid) {
      throw appError(validatedTaskId.message, 400);
    }

    const task = await taskRepository.findOneTask(
      validatedTaskId.value,
      validatedUserId.value,
      true,
    );

    if (!task) {
      throw appError("Task not found or not deleted", 404);
    }

    const storageValidation = await validateUserStorage(
      validatedUserId.value,
      task.size,
    );
    if (!storageValidation.valid) {
      throw appError("Storage limit exceeded. Maximum storage is 5 MB", 400);
    }

    const isRestored = await taskRepository.restoreTask(
      validatedTaskId.value,
      validatedUserId.value,
    );

    if (!isRestored) {
      throw appError("Task not found or not deleted", 404);
    }

    return responseSuccess("Task restored successfully");
  } catch (error) {
    throw error;
  }
};

export const updateTaskStatus = async (
  userId: string,
  taskId: string,
  data: IUpdateStatusTaskPayload,
): Promise<IResponseSucess> => {
  try {
    const validatedUserId = validationId(userId);
    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const validatedTaskId = validationId(taskId);
    if (!validatedTaskId.valid) {
      throw appError(validatedTaskId.message, 400);
    }

    const updated = await taskRepository.updateStatusTask(
      validatedTaskId.value,
      validatedUserId.value,
      data.isCompleted,
    );

    if (!updated) {
      throw appError("Task not found", 404);
    }

    return responseSuccess("Task status updated successfully");
  } catch (error) {
    throw error;
  }
};

export const getTaskCompleted = async (
  userId: string,
  params: IServiceParams,
): Promise<
  IResponseSucess<{
    tasks: IResultDataTask[];
    pagination: IResultMetaDataTask;
  }>
> => {
  try {
    const validatedId = validationId(userId);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const pagination = getPagination(params);

    const dataParams = {
      userId: validatedId.value,
      query: params.query,
      skip: pagination.skip,
      limit: pagination.limit,
      sort: pagination.sort,
    };

    const result = await taskRepository.findTasksByUserId(
      validatedId.value,
      dataParams,
      "completed",
    );

    const payload = {
      tasks: result.tasks.map((task) => ({
        id: task._id,
        title: task.title,
        description: task.description,
        startDate: task.start_date?.toISOString().split("T")[0] ?? null,
        endDate: task.end_date?.toISOString().split("T")[0] ?? null,
        priority: task.priority as "low" | "medium" | "high",
        isCompleted: task.is_completed,
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / pagination.limit),
      },
    };

    return responseSuccess("Get task completed successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const getTaskPending = async (
  userId: string,
  params: IServiceParams,
): Promise<
  IResponseSucess<{
    tasks: IResultDataTask[];
    pagination: IResultMetaDataTask;
  }>
> => {
  try {
    const validatedId = validationId(userId);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const pagination = getPagination(params);

    const dataParams = {
      userId: validatedId.value,
      query: params.query,
      skip: pagination.skip,
      limit: pagination.limit,
      sort: pagination.sort,
    };

    const result = await taskRepository.findTasksByUserId(
      validatedId.value,
      dataParams,
      "pending",
    );

    const payload = {
      tasks: result.tasks.map((task) => ({
        id: task._id,
        title: task.title,
        description: task.description,
        startDate: task.start_date?.toISOString().split("T")[0] ?? null,
        endDate: task.end_date?.toISOString().split("T")[0] ?? null,
        priority: task.priority as "low" | "medium" | "high",
        isCompleted: task.is_completed,
        isExpired: task.end_date
          ? expiredTask(task.end_date, task.is_completed)
          : null,
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / pagination.limit),
      },
    };

    return responseSuccess("Get task pending successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const taskDetail = async (
  userId: string,
  taskId: string,
): Promise<IResponseSucess<IResultDataTask>> => {
  try {
    const validatedUserId = validationId(userId);
    if (!validatedUserId.valid) {
      throw appError(validatedUserId.message, 400);
    }

    const validatedTaskId = validationId(taskId);
    if (!validatedTaskId.valid) {
      throw appError(validatedTaskId.message, 400);
    }

    const taskFindId = await taskRepository.findOneTask(
      validatedTaskId.value,
      validatedUserId.value,
      false,
    );

    if (!taskFindId) {
      throw appError("Task not found", 404);
    }

    const payload = {
      id: taskFindId._id.toString(),
      title: taskFindId.title,
      description: taskFindId.description,
      startDate: taskFindId.start_date?.toISOString().split("T")[0] ?? null,
      endDate: taskFindId.end_date?.toISOString().split("T")[0] ?? null,
      priority: taskFindId.priority as "low" | "medium" | "high",
      isCompleted: taskFindId.is_completed,
      isExpired: taskFindId.end_date
        ? expiredTask(taskFindId.end_date, taskFindId.is_completed)
        : null,
    };

    return responseSuccess("Get task detail successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const getTaskTrash = async (
  userId: string,
  params: IServiceParams,
): Promise<
  IResponseSucess<{
    tasks: IResultDataTask[];
    pagination: IResultMetaDataTask;
  }>
> => {
  try {
    const validatedId = validationId(userId);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const pagination = getPagination(params);

    const dataParams = {
      query: params.query,
      skip: pagination.skip,
      limit: pagination.limit,
      sort: pagination.sort,
    };

    const result = await taskRepository.findTasksByUserId(
      validatedId.value,
      dataParams,
      "all",
      true,
    );

    const payload = {
      tasks: result.tasks.map((task) => ({
        id: task._id,
        title: task.title,
        description: task.description,
        startDate: task.start_date?.toISOString().split("T")[0] ?? null,
        endDate: task.end_date?.toISOString().split("T")[0] ?? null,
        priority: task.priority as "low" | "medium" | "high",
        isCompleted: task.is_completed,
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / pagination.limit),
      },
    };

    return responseSuccess("Get task trash successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const getTrashStatistics = async (
  userid: string,
): Promise<IResponseSucess<IResultDataTrashStatistics>> => {
  try {
    const validatedId = validationId(userid);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const statistics = await taskRepository.findTasksStatistics(
      validatedId.value,
    );

    const percentage = Math.min(
      Math.round((statistics.usedBytes / MAX_USER_STORAGE) * 100),
      100,
    );

    const payload = {
      totalItems: statistics.totalItems,
      trashItems: statistics.trashItems,
      activeItems: statistics.activeItems,
      usedStorage: formatBytes(statistics.usedBytes),
      maxStorage: formatBytes(MAX_USER_STORAGE),
      percentage,
    };

    return responseSuccess("Get trash statistics successfully", payload);
  } catch (error) {
    throw error;
  }
};

export const deleteAllTaskTrash = async (
  userId: string,
): Promise<IResponseSucess> => {
  try {
    const validatedId = validationId(userId);
    if (!validatedId.valid) {
      throw appError(validatedId.message, 400);
    }

    const deletedCount = await taskRepository.hardDeleteMany(validatedId.value);
    if (deletedCount === 0) {
      throw appError("Trash is empty", 404);
    }

    return responseSuccess("Trash emptied successfully");
  } catch (error) {
    throw error;
  }
};
