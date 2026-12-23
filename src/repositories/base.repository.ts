import { Model, FilterQuery, UpdateQuery, Types } from "mongoose";
import databaseLogger from "../middleware/databaseLogger";

abstract class BaseRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  async findAll() {
    return databaseLogger(
      () => this.model.find().exec(),
      `${this.model.modelName}.findAll`,
    );
  }

  async findById(id: string, select?: string) {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    return databaseLogger(() => {
      const query = this.model.findById(id);

      if (select) {
        query.select(select);
      }

      return query.exec();
    }, `${this.model.modelName}.findById`);
  }

  async create(data: Partial<T>) {
    return databaseLogger(
      () => this.model.create(data),
      `${this.model.modelName}.create`,
    );
  }

  async update(id: string, data: UpdateQuery<T>) {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    return databaseLogger(
      () =>
        this.model
          .findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true,
          })
          .exec(),
      `${this.model.modelName}.update`,
    );
  }

  async updateOne(filter: FilterQuery<T>, update: UpdateQuery<T>) {
    return databaseLogger(
      () => this.model.updateOne(filter, update).exec(),
      `${this.model.modelName}.update one`,
    );
  }

  async delete(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    return databaseLogger(
      () => this.model.findByIdAndDelete(id),
      `${this.model.modelName}.delete`,
    );
  }

  async deleteOne(filter: FilterQuery<T>) {
    return databaseLogger(
      () => this.model.deleteOne(filter).exec(),
      `${this.model.modelName}.delete one`,
    );
  }

  async deleteMany(filter: FilterQuery<T>) {
    return databaseLogger(
      () => this.model.deleteMany(filter).exec(),
      `${this.model.modelName}.delete many`,
    );
  }

  async findOne(filter: FilterQuery<T>, select?: string) {
    return databaseLogger(() => {
      const query = this.model.findOne(filter);

      if (select) {
        query.select(select);
      }

      return query.exec();
    }, `${this.model.modelName}.find one`);
  }
}

export default BaseRepository;
