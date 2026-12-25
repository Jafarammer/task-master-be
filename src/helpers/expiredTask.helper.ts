const expiredTask = (endDate: Date, isCompleted: boolean): boolean => {
  if (isCompleted) return false;

  const dateString = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(endDate);

  const endOfDayWIB = new Date(`${dateString}T16:59:59.999Z`);

  return Date.now() > endOfDayWIB.getTime();
};

export default expiredTask;
