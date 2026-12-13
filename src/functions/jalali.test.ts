import { expect, it } from "vitest";
import {
  buildMonthGrid,
  firstWeekdayOfMonth,
  formatJalali,
  isLeapJalaliYear,
  jalaliMonthLength,
  monthGridRows,
  toGregorian,
  toJalali,
  toPersianDigits,
} from "./jalali";
import { getHolidayForDate, getUpcomingHolidays } from "./holidays";

it("converts Gregorian dates to the Jalali calendar", () => {
  expect(toJalali(new Date(2026, 2, 21))).toEqual({
    year: 1405,
    month: 1,
    day: 1,
  });
  expect(toJalali(new Date(2026, 2, 20))).toEqual({
    year: 1404,
    month: 12,
    day: 29,
  });
  expect(toJalali(new Date(2024, 2, 20))).toEqual({
    year: 1403,
    month: 1,
    day: 1,
  });
  expect(toJalali(new Date(2027, 2, 20))).toEqual({
    year: 1405,
    month: 12,
    day: 29,
  });
});

it("round trips between the two calendars", () => {
  expect(toGregorian(1405, 1, 1)).toEqual({ year: 2026, month: 3, day: 21 });
  expect(toGregorian(1403, 12, 30)).toEqual({ year: 2025, month: 3, day: 20 });
  expect(toGregorian(1400, 7, 15)).toEqual({ year: 2021, month: 10, day: 7 });
});

it("knows leap years and month lengths", () => {
  expect(isLeapJalaliYear(1403)).toBe(true);
  expect(isLeapJalaliYear(1405)).toBe(false);
  expect(jalaliMonthLength(1403, 12)).toBe(30);
  expect(jalaliMonthLength(1405, 12)).toBe(29);
  expect(jalaliMonthLength(1405, 7)).toBe(30);
  expect(jalaliMonthLength(1405, 1)).toBe(31);
});

it("formats a date in Persian", () => {
  expect(toPersianDigits("22 Azar 1405")).toBe("۲۲ Azar ۱۴۰۵");
  expect(formatJalali(new Date(2026, 11, 13))).toBe("یکشنبه ۲۲ آذر ۱۴۰۵");
});

it("lays a month out in week rows starting on Saturday", () => {
  const farvardin = buildMonthGrid(1405, 1);
  expect(firstWeekdayOfMonth(1405, 1)).toBe(0);
  expect(farvardin).toHaveLength(35);
  expect(farvardin[0]).toBe(1);
  expect(farvardin[30]).toBe(31);
  expect(farvardin[31]).toBeNull();

  const ordibehesht = buildMonthGrid(1405, 2);
  expect(firstWeekdayOfMonth(1405, 2)).toBe(3);
  expect(ordibehesht.slice(0, 3)).toEqual([null, null, null]);
  expect(ordibehesht[3]).toBe(1);
  expect(ordibehesht[33]).toBe(31);
  expect(ordibehesht[34]).toBeNull();

  expect(buildMonthGrid(1405, 7).filter((day) => day !== null)).toHaveLength(
    30,
  );
  expect(buildMonthGrid(1405, 12).filter((day) => day !== null)).toHaveLength(
    29,
  );
  expect(buildMonthGrid(1405, 1, 6)).toHaveLength(42);
  expect(monthGridRows(1405, 1)).toBe(5);
  expect(monthGridRows(1405, 2)).toBe(5);
});

it("finds the official holiday of a day", () => {
  expect(getHolidayForDate(new Date(2026, 3, 1))?.title).toBe(
    "روز جمهوری اسلامی ایران",
  );
  expect(getHolidayForDate(new Date(2026, 3, 5))).toBeUndefined();
});

it("lists the next holidays in order", () => {
  const upcoming = getUpcomingHolidays(new Date(2026, 3, 5), { count: 2 });

  expect(upcoming.map((item) => item.daysAway)).toEqual([9, 52]);
  expect(upcoming[0].jalali).toEqual({ year: 1405, month: 1, day: 25 });
  expect(upcoming[0].holiday.title).toBe("شهادت امام جعفر صادق (ع)");
});

it("does not invent holidays for years without data", () => {
  expect(getHolidayForDate(new Date(2035, 5, 1))).toBeUndefined();
  expect(getUpcomingHolidays(new Date(2035, 5, 1))).toEqual([]);
});
