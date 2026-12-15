export interface IResponseSucess<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export const responseSuccess = <T = unknown>(
  message: string,
  data?: T,
  success = true,
): IResponseSucess<T> => {
  return {
    success,
    message,
    data,
  };
};
