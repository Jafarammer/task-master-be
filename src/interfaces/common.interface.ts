export interface IServiceResponse<T = unknown> {
  error?: boolean;
  code: number;
  message: string;
  data?: T;
}

export interface IServiceParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: "asc" | "desc";
  query?: string;
}

export interface IPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ISorting {
  sortBy: string;
  order: "asc" | "desc";
}

export interface ISearch {
  query: string;
}

export interface IResponseMetadata {
  pagination?: IPagination;
  sorting?: ISorting;
  search?: ISearch;
}
