import { FilterQuery, UpdateQuery, QueryOptions, Types } from "mongoose";
import Task, { ITask } from "../models/task.model";
import {
  ITaskResult,
  ITaskPayload,
  ITaskRepositoryParams,
} from "../interfaces/task.interface";
import databaseLogger from "../middleware/databaseLogger";
import BaseRepository from "./base.repository";

class TaskRepository extends BaseRepository<ITask> {
  constructor() {
    super(Task);
  }

  async insertTask(
    userId: string,
    payload: ITaskPayload,
  ): Promise<ITaskResult> {
    const data: Partial<ITask> = {
      user_id: new Types.ObjectId(userId),
      title: payload.title,
      description: payload.description,
      start_date: new Date(payload.startDate),
      end_date: new Date(payload.endDate),
      priority: payload.priority,
      size: payload.size,
    };

    const result = await this.create(data);

    return {
      id: result._id.toString(),
      title: result.title,
      description: result.description,
      priority: result.priority,
      isCompleted: result.is_completed,
      startDate: result.start_date,
      endDate: result.end_date,
      size: result.size,
    };
  }

  async updateTask(
    userId: string,
    taskId: string,
    payload: ITaskPayload,
  ): Promise<ITaskResult | null> {
    const oldTask = await this.findById(taskId);
    if (!oldTask) {
      return null;
    }

    const updateData: Partial<ITask> = {};

    if (payload.title !== undefined && payload.title !== oldTask.title) {
      updateData.title = payload.title;
    }

    if (
      payload.description !== undefined &&
      payload.description !== oldTask.description
    ) {
      updateData.description = payload.description;
    }

    if (
      payload.priority !== undefined &&
      payload.priority !== oldTask.priority
    ) {
      updateData.priority = payload.priority;
    }

    if (
      payload.isCompleted !== undefined &&
      payload.isCompleted !== oldTask.is_completed
    ) {
      updateData.is_completed = payload.isCompleted;
    }

    if (
      payload.startDate !== undefined &&
      payload.startDate.getTime() !== oldTask.start_date.getTime()
    ) {
      updateData.start_date = payload.startDate;
    }

    if (
      payload.endDate !== undefined &&
      payload.endDate.getTime() !== oldTask.end_date.getTime()
    ) {
      updateData.end_date = payload.endDate;
    }

    if (payload.size !== undefined && payload.size !== oldTask.size) {
      updateData.size = payload.size;
    }

    if (Object.keys(updateData).length === 0) {
      return {
        id: oldTask._id.toString(),
        title: oldTask.title,
        description: oldTask.description,
        startDate: oldTask.start_date,
        endDate: oldTask.end_date,
        priority: oldTask.priority,
        isCompleted: oldTask.is_completed,
        size: oldTask.size,
      };
    }

    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: null,
    };

    const update: UpdateQuery<ITask> = {
      $set: updateData,
    };

    const options: QueryOptions = {
      new: true,
      runValidators: true,
    };

    const result = await databaseLogger(
      () => this.model.findOneAndUpdate(filter, update, options).exec(),
      `${this.model.modelName}.update task`,
    );

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      title: result.title,
      description: result.description,
      priority: result.priority,
      isCompleted: result.is_completed,
      startDate: result.start_date,
      endDate: result.end_date,
      size: result.size,
    };
  }

  async findOneTask(
    taskId: string,
    userId: string,
    deletedAt = false,
  ): Promise<ITaskResult | null> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: !deletedAt
        ? null
        : {
            $ne: null,
          },
    };

    const result = await this.findOne(filter);

    if (!result) {
      return null;
    }

    return {
      id: result._id.toString(),
      title: result.title,
      description: result.description,
      priority: result.priority,
      isCompleted: result.is_completed,
      startDate: result.start_date,
      endDate: result.end_date,
      size: result.size,
    };
  }

  async findTasksByUserId(
    userId: string,
    params: ITaskRepositoryParams,
    type: "completed" | "pending" | "all",
    deletedAt = false,
  ): Promise<{ tasks: ITaskResult[]; total: number }> {
    const filter: FilterQuery<ITask> = {
      user_id: userId,
      deleted_at: deletedAt ? { $ne: null } : null,
      ...(type === "completed" && { is_completed: true }),
      ...(type === "pending" && { is_completed: false }),
    };

    if (params.query) {
      filter.$or = [
        { title: { $regex: params.query, $options: "i" } },
        { description: { $regex: params.query, $options: "i" } },
      ];
    }

    const [tasks, total] = await Promise.all([
      databaseLogger(
        () =>
          this.model
            .find(filter)
            .select(
              "_id title description start_date end_date priority is_completed size",
            )
            .sort(params.sort)
            .skip(params.skip)
            .limit(params.limit)
            .lean()
            .exec(),
        `${this.model.modelName}.find tasks ${type} deletedAt ${deletedAt}`,
      ),

      databaseLogger(
        () => this.model.countDocuments(filter).exec(),
        `${this.model.modelName}.count tasks ${type} deletedAt ${deletedAt}`,
      ),
    ]);

    const result: ITaskResult[] = tasks.map((task) => ({
      id: task._id.toString(),
      title: task.title,
      description: task.description,
      startDate: task.start_date,
      endDate: task.end_date,
      priority: task.priority,
      isCompleted: task.is_completed,
      size: task.size,
    }));

    return { tasks: result, total };
  }

  async findTasksStatistics(userId: string): Promise<{
    totalItems: number;
    trashItems: number;
    activeItems: number;
    usedBytes: number;
  }> {
    const [totalItems, trashItems, activeItems, storageResult] =
      await Promise.all([
        databaseLogger(
          () => this.model.countDocuments({ user_id: userId }),
          `${this.model.modelName}.count total items`,
        ),
        databaseLogger(
          () =>
            this.model.countDocuments({
              user_id: userId,
              deleted_at: { $ne: null },
            }),
          `${this.model.name}.count trash items`,
        ),
        databaseLogger(
          () =>
            this.model.countDocuments({ user_id: userId, deleted_at: null }),
          `${this.model.name}.count active items`,
        ),
        databaseLogger(
          () =>
            this.model.aggregate<{ totalSize: number }>([
              {
                $match: {
                  user_id: userId,
                },
              },
              {
                $group: {
                  _id: null,
                  totalSize: {
                    $sum: "$size",
                  },
                },
              },
            ]),
          `${this.model.modelName}.aggregate user bytes`,
        ),
      ]);

    return {
      totalItems,
      trashItems,
      activeItems,
      usedBytes: storageResult[0]?.totalSize ?? 0,
    };
  }

  async softDeleteTask(taskId: string, userId: string): Promise<boolean> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: null,
    };
    const update: UpdateQuery<ITask> = {
      $set: {
        deleted_at: new Date(),
      },
    };

    const result = await this.updateOne(filter, update);

    return result.modifiedCount > 0;
  }

  async hardDeleteOne(taskId: string, userId: string): Promise<boolean> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: {
        $ne: null,
      },
    };

    const result = await this.deleteOne(filter);

    return result.deletedCount > 0;
  }

  async hardDeleteMany(userId: string): Promise<number> {
    const filter: FilterQuery<ITask> = {
      user_id: userId,
      deleted_at: {
        $ne: null,
      },
    };

    const result = await this.deleteMany(filter);

    return result.deletedCount;
  }

  async restoreTask(taskId: string, userId: string): Promise<boolean> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: {
        $ne: null,
      },
    };
    const update: UpdateQuery<ITask> = {
      $set: {
        deleted_at: null,
      },
    };

    const result = await this.updateOne(filter, update);

    return result.modifiedCount > 0;
  }

  async updateStatusTask(
    taskId: string,
    userId: string,
    isCompleted: boolean,
  ): Promise<boolean> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: null,
    };
    const update: UpdateQuery<ITask> = {
      $set: {
        is_completed: isCompleted,
      },
    };

    const result = await this.updateOne(filter, update);

    return result.modifiedCount > 0;
  }
}

export default new TaskRepository();
