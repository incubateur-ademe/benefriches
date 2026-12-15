export const roundEstimatedValue = (value: number) => {
  if (value < 100) {
    return Math.ceil(value / 100) * 100;
  }
  if (value < 1000) {
    return Math.round(value / 100) * 100;
  }
  return Math.round(value / 1000) * 1000;
};
