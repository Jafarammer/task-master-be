import { Schema, model, Types, Document } from "mongoose";

export interface IToken extends Document {
  user_id: Types.ObjectId;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

const tokenSchema = new Schema<IToken>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    token_hash: {
      type: String,
      required: true,
      unique: true,
    },
    expires_at: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },
);

tokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const Token = model<IToken>("Token", tokenSchema);

export default Token;
