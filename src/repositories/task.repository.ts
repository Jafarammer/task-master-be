import { FilterQuery, UpdateQuery, QueryOptions, Types } from "mongoose";
import Task, { ITask } from "../models/task.model";
import {
  IGetTaskRepositoryResult,
  IPayloadRepository,
  IGetTaskRepositoryParams,
  ITaskRepositoryResult,
} from "../interfaces/task.interface";
import databaseLogger from "../middleware/databaseLogger";
import BaseRepository from "./base.repository";

class TaskRepository extends BaseRepository<ITask> {
  constructor() {
    super(Task);
  }

  async insertTask(payload: IPayloadRepository): Promise<ITask> {
    const data = {
      user_id: new Types.ObjectId(payload.userId),
      title: payload.title,
      description: payload.description,
      start_date: new Date(payload.startDate),
      end_date: new Date(payload.endDate),
      priority: payload.priority,
      size: payload.size,
    };

    return this.create(data);
  }

  async updateTaskByIdAndUserId(
    payload: IPayloadRepository,
  ): Promise<ITask | null> {
    const filter: FilterQuery<ITask> = {
      _id: payload.taskId,
      user_id: payload.userId,
      deleted_at: null,
    };
    const update: UpdateQuery<ITask> = {
      $set: {
        title: payload.title,
        description: payload.description,
        start_date: payload.startDate,
        end_date: payload.endDate,
        priority: payload.priority,
        size: payload.size,
      },
    };
    const options: QueryOptions = {
      new: true,
      runValidators: true,
    };

    return databaseLogger(
      () =>
        this.model
          .findOneAndUpdate(filter, update, options)
          .select(
            "_id title description start_date end_date priority is_completed size",
          )
          .lean<ITask>()
          .exec(),
      `${this.model.modelName}.updateTaskByIdAndUserId`,
    );
  }

  async findOneTask(
    taskId: string,
    userId: string,
    deletedAt: boolean,
  ): Promise<ITask | null> {
    const filter: FilterQuery<ITask> = {
      _id: taskId,
      user_id: userId,
      deleted_at: !deletedAt
        ? null
        : {
            $ne: null,
          },
    };

    return this.findOne(filter);
  }

  async findTasksByUserId(
    userId: string,
    params: IGetTaskRepositoryParams,
    type: "completed" | "pending" | "all",
    deletedAt = false,
  ): Promise<IGetTaskRepositoryResult> {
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
              "_id title description start_date end_date priority is_completed",
            )
            .sort(params.sort)
            .skip(params.skip)
            .limit(params.limit)
            .lean<ITaskRepositoryResult[]>()
            .exec(),
        `${this.model.modelName}.find tasks ${type} Detetd At ${deletedAt}`,
      ),

      databaseLogger(
        () => this.model.countDocuments(filter),
        `${this.model.modelName}.count tasks ${type} Detetd At ${deletedAt}`,
      ),
    ]);

    return { tasks, total };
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
