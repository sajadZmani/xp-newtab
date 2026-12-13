import { iranHolidays, type IranHoliday } from "../data/iranHolidays";
import type { JalaliDate } from "./jalali";
import {
  dayNumberOf,
  dayNumberToDate,
  toJalali,
  toJalaliFromDayNumber,
} from "./jalali";

export interface HolidayOccurrence {
  holiday: IranHoliday;
  date: Date;
  jalali: JalaliDate;
  /** 0 means today, 1 means tomorrow, and so on. */
  daysAway: number;
}

/** The official holiday that falls on the given date, if any. */
export function getHolidayForDate(date: Date) {
  const { year, month, day } = toJalali(date);
  return iranHolidays[year]?.find(
    (holiday) => holiday.month === month && holiday.day === day,
  );
}

/** Whether the bundled calendar has data for the given Jalali year. */
export function hasHolidayData(year: number) {
  return Boolean(iranHolidays[year]);
}

/** Holiday days of one Jalali month, keyed by day of month. */
export function getMonthHolidays(year: number, month: number) {
  const days = new Map<number, IranHoliday>();

  for (const holiday of iranHolidays[year] ?? []) {
    if (holiday.month === month) {
      days.set(holiday.day, holiday);
    }
  }

  return days;
}

/**
 * Holidays from `from` onwards, in calendar order. The list stops at the last
 * Jalali year that has data, so it never invents dates.
 */
export function getUpcomingHolidays(
  from: Date,
  { count = 1, withinDays = 400 }: { count?: number; withinDays?: number } = {},
) {
  const start = dayNumberOf(
    from.getFullYear(),
    from.getMonth() + 1,
    from.getDate(),
  );
  const upcoming: HolidayOccurrence[] = [];

  for (let offset = 0; offset <= withinDays; offset += 1) {
    const dayNumber = start + offset;
    const jalali = toJalaliFromDayNumber(dayNumber);
    const yearHolidays = iranHolidays[jalali.year];

    if (yearHolidays) {
      const holiday = yearHolidays.find(
        (item) => item.month === jalali.month && item.day === jalali.day,
      );
      if (holiday) {
        upcoming.push({
          holiday,
          date: dayNumberToDate(dayNumber),
          jalali,
          daysAway: offset,
        });
        if (upcoming.length === count) {
          break;
        }
      }
    }
  }

  return upcoming;
}
