// Solar Hijri (Jalali / Shamsi) calendar math.
// The algorithms follow the well known jalaali-js implementation, which is
// based on the 33 year cycle used by the official Iranian calendar.

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export const jalaliMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

// Indexed by Date#getDay(), so index 0 is Sunday.
export const jalaliWeekdays = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
  "شنبه",
];

/** Short weekday names in Iranian week order, Saturday first. */
export const jalaliWeekdayInitials = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

// Truncating division and remainder, as the calendar algorithm requires.
function div(a: number, b: number) {
  return Math.trunc(a / b);
}

function mod(a: number, b: number) {
  return a - Math.trunc(a / b) * b;
}

function jalaliCalendar(year: number) {
  const gregorianYear = year + 621;
  let leapJ = -14;
  let previousBreak = BREAKS[0];
  let jump = 0;

  for (let i = 1; i < BREAKS.length; i += 1) {
    const nextBreak = BREAKS[i];
    jump = nextBreak - previousBreak;
    if (year < nextBreak) {
      break;
    }
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    previousBreak = nextBreak;
  }

  let yearsFromBreak = year - previousBreak;
  leapJ += div(yearsFromBreak, 33) * 8 + div(mod(yearsFromBreak, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - yearsFromBreak === 4) {
    leapJ += 1;
  }

  const leapG =
    div(gregorianYear, 4) - div((div(gregorianYear, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - yearsFromBreak < 6) {
    yearsFromBreak = yearsFromBreak - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(yearsFromBreak + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }

  return { leap, gregorianYear, march };
}

/** Days since the Unix epoch style Julian day number for a Gregorian date. */
function gregorianToDayNumber(year: number, month: number, day: number) {
  let dayNumber =
    div((year + div(month - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(month + 9, 12) + 2, 5) +
    day -
    34840408;
  dayNumber =
    dayNumber - div(div(year + 100100 + div(month - 8, 6), 100) * 3, 4) + 752;
  return dayNumber;
}

function dayNumberToGregorian(dayNumber: number) {
  let j = 4 * dayNumber + 139361631;
  j = j + div(div(4 * dayNumber + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const day = div(mod(i, 153), 5) + 1;
  const month = mod(div(i, 153), 12) + 1;
  const year = div(j, 1461) - 100100 + div(8 - month, 6);
  return { year, month, day };
}

function jalaliToDayNumber(year: number, month: number, day: number) {
  const calendar = jalaliCalendar(year);
  return (
    gregorianToDayNumber(calendar.gregorianYear, 3, calendar.march) +
    (month - 1) * 31 -
    div(month, 7) * (month - 7) +
    day -
    1
  );
}

function dayNumberToJalali(dayNumber: number) {
  let gregorianYear = dayNumberToGregorian(dayNumber).year;
  let jalaliYear = gregorianYear - 621;
  const calendar = jalaliCalendar(jalaliYear);
  const firstFarvardin = gregorianToDayNumber(gregorianYear, 3, calendar.march);
  let passed = dayNumber - firstFarvardin;

  if (passed >= 0) {
    if (passed <= 185) {
      return {
        year: jalaliYear,
        month: 1 + div(passed, 31),
        day: mod(passed, 31) + 1,
      };
    }
    passed -= 186;
  } else {
    jalaliYear -= 1;
    passed += 179;
    if (calendar.leap === 1) {
      passed += 1;
    }
  }

  return {
    year: jalaliYear,
    month: 7 + div(passed, 30),
    day: mod(passed, 30) + 1,
  };
}

/** Julian day number of a local calendar date, used for day arithmetic. */
export function dayNumberOf(year: number, month: number, day: number) {
  return gregorianToDayNumber(year, month, day);
}

export function dayNumberToDate(dayNumber: number) {
  const { year, month, day } = dayNumberToGregorian(dayNumber);
  return new Date(year, month - 1, day);
}

/** Converts a JavaScript Date (in local time) to the Jalali calendar. */
export function toJalali(date: Date): JalaliDate {
  return dayNumberToJalali(
    gregorianToDayNumber(
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate(),
    ),
  );
}

export function toJalaliFromDayNumber(dayNumber: number) {
  return dayNumberToJalali(dayNumber);
}

export function toGregorian(year: number, month: number, day: number) {
  return dayNumberToGregorian(jalaliToDayNumber(year, month, day));
}

export function toGregorianDate(year: number, month: number, day: number) {
  const { year: gy, month: gm, day: gd } = toGregorian(year, month, day);
  return new Date(gy, gm - 1, gd);
}

export function isLeapJalaliYear(year: number) {
  return jalaliCalendar(year).leap === 0;
}

export function jalaliMonthLength(year: number, month: number) {
  if (month <= 6) {
    return 31;
  }
  if (month <= 11) {
    return 30;
  }
  return isLeapJalaliYear(year) ? 30 : 29;
}

/** 0 = شنبه (Saturday) … 6 = جمعه (Friday), the Iranian week. */
export function firstWeekdayOfMonth(year: number, month: number) {
  return (toGregorianDate(year, month, 1).getDay() + 1) % 7;
}

/** How many week rows a month needs, 5 or 6. */
export function monthGridRows(year: number, month: number) {
  const filled =
    firstWeekdayOfMonth(year, month) + jalaliMonthLength(year, month);
  return Math.ceil(filled / 7);
}

/**
 * The month laid out in week rows, each row starting on Saturday. Cells
 * outside the month are null so the cells stay aligned in the grid.
 */
export function buildMonthGrid(
  year: number,
  month: number,
  weeks = monthGridRows(year, month),
) {
  const cells: (number | null)[] = new Array<number | null>(weeks * 7).fill(
    null,
  );
  const start = firstWeekdayOfMonth(year, month);
  const length = jalaliMonthLength(year, month);

  for (let day = 1; day <= length; day += 1) {
    cells[start + day - 1] = day;
  }

  return cells;
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** Converts every ASCII digit in the input to its Persian counterpart. */
export function toPersianDigits(value: string | number) {
  return String(value).replace(
    /[0-9]/g,
    (digit) => PERSIAN_DIGITS[Number(digit)],
  );
}

/** e.g. "جمعه ۲۲ آذر ۱۴۰۵" */
export function formatJalali(date: Date) {
  const { year, month, day } = toJalali(date);
  const weekday = jalaliWeekdays[date.getDay()];
  return toPersianDigits(
    `${weekday} ${day} ${jalaliMonths[month - 1]} ${year}`,
  );
}
