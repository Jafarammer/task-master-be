export interface ITaskPayload {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  priority: "low" | "medium" | "high";
  size: number;
  isCompleted: boolean;
}

export interface ITaskResult {
  id: string;
  title: string;
  description: string;
  startDate: Date;
  endDate: Date;
  priority: "low" | "medium" | "high";
  isCompleted: boolean;
  size: number;
}

export interface ITaskResponse {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  priority: "low" | "medium" | "high";
  isCompleted: boolean;
  isExpired?: boolean;
}

export interface ITaskResponseStatistics {
  totalItems: number;
  trashItems: number;
  activeItems: number;
  usedStorage: string;
  maxStorage: string;
  percentage: number;
}

export interface ITaskRepositoryParams {
  userId?: string;
  query?: string;
  skip: number;
  limit: number;
  sort: Record<string, 1 | -1>;
}
