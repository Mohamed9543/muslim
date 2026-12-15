import { body } from 'express-validator';

const counter = (field: string, max: number) => body(field).optional().isInt({ min: 0, max }).withMessage(`${field} must be an integer 0..${max}`).toInt();

export const updateUserStatisticsValidator = [
  counter('totalPagesRead', 10_000_000),
  counter('totalAyahsRead', 100_000_000),
  counter('totalDhikrCount', 100_000_000),
  counter('totalKhatmasCompleted', 100_000),
  counter('currentStreakDays', 100_000),
];
