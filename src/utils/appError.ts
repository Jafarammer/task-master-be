interface IAppError extends Error {
  statusCode: number;
}

export const appError = (message: string, statusCode: number): IAppError => {
  const error = new Error(message) as IAppError;

  error.statusCode = statusCode;

  return error;
};

export default appError;
