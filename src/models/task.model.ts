import { Schema, model, Document, Types } from "mongoose";

export type TaskPriority = "low" | "medium" | "high";

export interface ITask extends Document {
  user_id: Types.ObjectId;
  title: string;
  description: string;
  start_date: Date;
  end_date: Date;
  due_date?: Date;
  priority: TaskPriority;
  is_completed: boolean;
  deleted_at: Date | null;
  size: number;
  created_at: Date;
  updated_at: Date;
}

const taskSchema = new Schema<ITask>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    start_date: { type: Date, required: true },
    end_date: { type: Date, required: true },

    due_date: { type: Date },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    is_completed: {
      type: Boolean,
      default: false,
    },

    deleted_at: {
      type: Date,
      default: null,
    },

    size: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

export default model<ITask>("Task", taskSchema);
