import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Draggable from "react-draggable";
import styled, { css } from "styled-components";
import type { StyleProps } from "../../types";
import {
  buildMonthGrid,
  jalaliMonths,
  jalaliWeekdayInitials,
  jalaliWeekdays,
  toJalali,
  toPersianDigits,
} from "../../functions/jalali";
import {
  getHolidayForDate,
  getMonthHolidays,
  getUpcomingHolidays,
  hasHolidayData,
} from "../../functions/holidays";
import { useStore } from "../../Store";

const gregorianMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface Position {
  x: number;
  y: number;
}

/** Keeps a point inside the desktop so the panel can never be dragged away. */
function clampToDesktop(element: HTMLElement, point: Position): Position {
  const parent = element.offsetParent as HTMLElement | null;
  const width = parent?.clientWidth ?? window.innerWidth;
  const height = parent?.clientHeight ?? window.innerHeight;
  const maxX = Math.max(0, width - element.offsetWidth);
  const maxY = Math.max(0, height - element.offsetHeight);

  return {
    x: Math.min(Math.max(0, Math.round(point.x)), maxX),
    y: Math.min(Math.max(0, Math.round(point.y)), maxY),
  };
}

function defaultPosition(element: HTMLElement): Position {
  const parent = element.offsetParent as HTMLElement | null;
  const width = parent?.clientWidth ?? window.innerWidth;
  const height = parent?.clientHeight ?? window.innerHeight;

  return clampToDesktop(element, {
    x: width - element.offsetWidth - 12,
    y: (height - element.offsetHeight) / 2,
  });
}

function getDayCountdown(daysAway: number) {
  if (daysAway === 1) {
    return "فردا";
  }
  return `${toPersianDigits(daysAway)} روز دیگر`;
}

/** Chevrons are drawn, not typed, so RTL mirroring cannot flip them. */
function Chevron({
  direction,
  double = false,
}: {
  direction: "left" | "right";
  double?: boolean;
}) {
  const paths =
    direction === "right"
      ? double
        ? ["M1 1.2 4 4.2 1 7.2", "M5 1.2 8 4.2 5 7.2"]
        : ["M2 1.2 5 4.2 2 7.2"]
      : double
        ? ["M4 1.2 1 4.2 4 7.2", "M8 1.2 5 4.2 8 7.2"]
        : ["M5 1.2 2 4.2 5 7.2"];

  return (
    <svg
      width={double ? 9 : 6}
      height="9"
      viewBox={double ? "0 0 9 9" : "0 0 6 9"}
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((path) => (
        <path
          key={path}
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function PersianDate() {
  const [now, setNow] = useState(() => new Date());
  const [view, setView] = useState(() => {
    const { year, month } = toJalali(new Date());
    return { year, month };
  });

  const nodeRef = useRef<HTMLDivElement>(null);
  const savedPosition = useStore((state) => state.calendarData);
  const setCalendarData = useStore((state) => state.setCalendarData);
  const windowsOS = useStore((state) => state.settingsData.windowsOS);
  const [position, setPosition] = useState<Position | null>(() =>
    savedPosition ? { x: savedPosition.xCoord, y: savedPosition.yCoord } : null,
  );

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  useLayoutEffect(() => {
    const element = nodeRef.current;
    if (!element) return;
    setPosition((current) =>
      current ? clampToDesktop(element, current) : defaultPosition(element),
    );
  }, []);

  useEffect(() => {
    const keepOnDesktop = () => {
      const element = nodeRef.current;
      if (!element) return;
      setPosition((current) => {
        if (!current) return current;
        const next = clampToDesktop(element, current);
        return next.x === current.x && next.y === current.y ? current : next;
      });
    };
    window.addEventListener("resize", keepOnDesktop);
    return () => window.removeEventListener("resize", keepOnDesktop);
  }, []);

  const today = toJalali(now);
  const holidayToday = getHolidayForDate(now);
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  const upcoming = getUpcomingHolidays(tomorrow, { count: 1 })[0];

  const weeks = useMemo(
    () => buildMonthGrid(view.year, view.month),
    [view.year, view.month],
  );
  const holidays = useMemo(
    () => getMonthHolidays(view.year, view.month),
    [view.year, view.month],
  );

  const isViewingToday = view.year === today.year && view.month === today.month;

  function shiftMonth(offset: number) {
    setView((current) => {
      const month = current.month + offset;
      if (month < 1) {
        return { year: current.year - 1, month: 12 };
      }
      if (month > 12) {
        return { year: current.year + 1, month: 1 };
      }
      return { ...current, month };
    });
  }

  function shiftYear(offset: number) {
    setView((current) => ({ ...current, year: current.year + offset }));
  }

  return (
    <Draggable
      nodeRef={nodeRef}
      handle=".calendar-title-bar"
      cancel="button"
      bounds="parent"
      position={position ?? { x: 0, y: 0 }}
      onDrag={(_event, data) => setPosition({ x: data.x, y: data.y })}
      onStop={(_event, data) => {
        setPosition({ x: data.x, y: data.y });
        setCalendarData({ xCoord: data.x, yCoord: data.y });
      }}
    >
      <Panel
        ref={nodeRef}
        data-cy="persian-date"
        lang="fa"
        dir="rtl"
        aria-label="تقویم شمسی"
        windowsOS={windowsOS}
        style={{ visibility: position ? "visible" : "hidden" }}
      >
        <div
          className="title-bar calendar-title-bar"
          title="برای جابه‌جایی بکشید"
        >
          <div className="title-bar-text">تقویم شمسی</div>
        </div>
        <Body windowsOS={windowsOS} className="window-body calendar-body">
          <Handle>
            <Weekday>{jalaliWeekdays[now.getDay()]}</Weekday>
            <Day>{toPersianDigits(today.day)}</Day>
            <Month>
              {jalaliMonths[today.month - 1]} {toPersianDigits(today.year)}
            </Month>
            <Gregorian>
              {now.getDate()} {gregorianMonths[now.getMonth()]}{" "}
              {now.getFullYear()}
            </Gregorian>
          </Handle>

          <CalendarHeader>
            <NavButton
              type="button"
              aria-label="سال قبل"
              data-cy="calendar-previous-year"
              onClick={() => shiftYear(-1)}
            >
              <Chevron direction="right" double />
            </NavButton>
            <NavButton
              type="button"
              aria-label="ماه قبل"
              data-cy="calendar-previous-month"
              onClick={() => shiftMonth(-1)}
            >
              <Chevron direction="right" />
            </NavButton>
            <NavLabel>
              {jalaliMonths[view.month - 1]} {toPersianDigits(view.year)}
            </NavLabel>
            <NavButton
              type="button"
              aria-label="ماه بعد"
              data-cy="calendar-next-month"
              onClick={() => shiftMonth(1)}
            >
              <Chevron direction="left" />
            </NavButton>
            <NavButton
              type="button"
              aria-label="سال بعد"
              data-cy="calendar-next-year"
              onClick={() => shiftYear(1)}
            >
              <Chevron direction="left" double />
            </NavButton>
          </CalendarHeader>

          <Grid role="grid">
            {jalaliWeekdayInitials.map((initial) => (
              <WeekdayCell key={initial} role="columnheader">
                {initial}
              </WeekdayCell>
            ))}
            {weeks.map((day, index) =>
              day === null ? (
                <EmptyCell key={`empty-${index}`} role="gridcell" />
              ) : (
                <DayCell
                  key={day}
                  role="gridcell"
                  $holiday={holidays.has(day)}
                  $today={isViewingToday && day === today.day}
                  aria-current={
                    isViewingToday && day === today.day ? "date" : undefined
                  }
                  title={holidays.get(day)?.title}
                >
                  {toPersianDigits(day)}
                </DayCell>
              ),
            )}
          </Grid>

          {holidayToday && (
            <Footer>
              <HolidayFlag>تعطیل رسمی</HolidayFlag>
              <HolidayTitle>{holidayToday.title}</HolidayTitle>
            </Footer>
          )}

          {!holidayToday && upcoming && (
            <Footer>
              <NextLabel>تعطیلی بعدی</NextLabel>
              <HolidayTitle>{upcoming.holiday.title}</HolidayTitle>
              <NextMeta>
                {toPersianDigits(upcoming.jalali.day)}{" "}
                {jalaliMonths[upcoming.jalali.month - 1]} —{" "}
                {getDayCountdown(upcoming.daysAway)}
              </NextMeta>
            </Footer>
          )}

          {!hasHolidayData(view.year) && (
            <Footer>
              <NextMeta>تعطیلات این سال ثبت نشده است</NextMeta>
            </Footer>
          )}

          {!isViewingToday && (
            <TodayButton
              type="button"
              data-cy="calendar-today"
              onClick={() => setView({ year: today.year, month: today.month })}
            >
              امروز
            </TodayButton>
          )}
        </Body>
      </Panel>
    </Draggable>
  );
}

const Panel = styled.aside<StyleProps>`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 15rem;
  font-family: "Vazirmatn", Tahoma, "Segoe UI", sans-serif;
  text-align: center;
  direction: rtl;
  user-select: none;

  .calendar-title-bar {
    cursor: move;
  }

  .calendar-title-bar .title-bar-text {
    width: 100%;
    text-align: center;
    padding-inline-start: 0;
  }

  ${(props) =>
    props.windowsOS === 0 &&
    css`
      --cal-text: #1b1b1b;
      --cal-muted: rgba(0, 0, 0, 0.55);
      --cal-line: rgba(0, 0, 0, 0.16);
      --cal-holiday: #b00000;
      --cal-today-bg: #316ac5;
      --cal-today-color: #fff;
      --cal-today-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.55);
      --cal-flag-bg: #316ac5;
      --cal-flag-color: #fff;

      padding: 0 3px 3px;
      color: var(--cal-text);
      background: #ece9d8;
      border-radius: 8px 8px 3px 3px;
      box-shadow:
        inset -1px -1px #00138c,
        inset 1px 1px #0831d9,
        inset -2px -2px #001ea0,
        inset 2px 2px #166aee,
        inset -3px -3px #003bda,
        inset 3px 3px #0855dd,
        0.2rem 0.3rem 0.8rem rgba(0, 0, 0, 0.45);

      .calendar-body {
        margin: 0;
        border: 0;
        box-shadow: none;
        background: transparent;
      }
    `}

  ${(props) =>
    props.windowsOS === 1 &&
    css`
      --cal-text: #000;
      --cal-muted: rgba(0, 0, 0, 0.5);
      --cal-line: #808080;
      --cal-holiday: #a00000;
      --cal-today-bg: #000080;
      --cal-today-color: #fff;
      --cal-today-shadow: inset 0 0 0 1px #fff;
      --cal-flag-bg: #000080;
      --cal-flag-color: #fff;

      padding: 3px;
      color: var(--cal-text);
      background: #c0c0c0;
      box-shadow:
        inset -1px -1px #0a0a0a,
        inset 1px 1px #dfdfdf,
        inset -2px -2px grey,
        inset 2px 2px #fff,
        0.15rem 0.15rem 0.5rem rgba(0, 0, 0, 0.4);

      .calendar-body {
        margin: 0;
        border: 0;
        box-shadow: none;
        background: transparent;
      }
    `}

  ${(props) =>
    props.windowsOS === 2 &&
    css`
      --cal-text: #12293f;
      --cal-muted: rgba(16, 42, 66, 0.6);
      --cal-line: rgba(21, 60, 96, 0.18);
      --cal-holiday: #c22b21;
      --cal-today-bg: linear-gradient(180deg, #d8eefc, #aed9f6);
      --cal-today-color: #0b2740;
      --cal-today-shadow:
        inset 0 0 0 1px #7fb6de, 0 0 0.35rem rgba(120, 200, 255, 0.8);
      --cal-flag-bg: linear-gradient(180deg, #e06555, #b22a1c);
      --cal-flag-color: #fff;

      color: var(--cal-text);
      background: rgba(246, 251, 255, 0.94);
      border-radius: 6px;
      box-shadow:
        0 0.35rem 1rem rgba(0, 0, 0, 0.35),
        inset 0 0 0 1px rgba(255, 255, 255, 0.9);

      .calendar-title-bar {
        border-radius: 6px 6px 0 0;
      }

      .calendar-body {
        margin: 0;
        border: 0;
        box-shadow: none;
        background: transparent;
      }
    `}
`;

const Body = styled.div<StyleProps>`
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  width: 100%;

  ${(props) =>
    props.windowsOS === 0 &&
    css`
      padding: 0.35rem 0.45rem 0.4rem;
    `}
  ${(props) =>
    props.windowsOS === 1 &&
    css`
      padding: 0.35rem 0.4rem 0.45rem;
    `}
  ${(props) =>
    props.windowsOS === 2 &&
    css`
      padding: 0.45rem 0.55rem 0.55rem;
    `}
`;

const Handle = styled.div<StyleProps>`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  cursor: move;
`;

const Weekday = styled.span<StyleProps>`
  font-size: 0.8rem;
  opacity: 0.85;
`;

const Day = styled.span<StyleProps>`
  font-size: 2.3rem;
  line-height: 1.15;
  font-weight: bold;
`;

const Month = styled.span<StyleProps>`
  font-size: 0.95rem;
`;

const Gregorian = styled.span<StyleProps>`
  direction: ltr;
  margin-top: 0.1rem;
  font-size: 0.62rem;
  color: var(--cal-muted);
  opacity: 0.8;
`;

const CalendarHeader = styled.div<StyleProps>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-top: 0.5rem;
  padding-top: 0.45rem;
  border-top: 1px solid var(--cal-line);
`;

const NavButton = styled.button<StyleProps>`
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 1.35rem;
  height: 1.35rem;
  min-width: 1.35rem;
  min-height: 1.35rem;
  padding: 0;
  font-family: inherit;
  line-height: 1;
  color: var(--cal-text);

  &:active {
    padding: 0;
  }
`;

const NavLabel = styled.span<StyleProps>`
  flex: 1;
  font-size: 0.85rem;
  font-weight: bold;
  white-space: nowrap;
`;

const Grid = styled.div<StyleProps>`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: 0.1rem;
  width: 100%;
  margin-top: 0.25rem;
`;

const WeekdayCell = styled.span<StyleProps>`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 1.2rem;
  font-size: 0.65rem;
  opacity: 0.6;

  &:last-child {
    color: var(--cal-holiday);
    opacity: 0.9;
  }
`;

const EmptyCell = styled.span<StyleProps>`
  height: 1.5rem;
`;

const DayCell = styled.span<{ $today: boolean; $holiday: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 1.5rem;
  font-size: 0.78rem;
  color: var(--cal-text);
  border-radius: 0.2rem;

  ${(props) =>
    props.$holiday &&
    css`
      color: var(--cal-holiday);
      font-weight: bold;
    `}

  ${(props) =>
    props.$today &&
    css`
      color: var(--cal-today-color);
      font-weight: bold;
      background: var(--cal-today-bg);
      box-shadow: var(--cal-today-shadow);
    `}
`;

const Footer = styled.div<StyleProps>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  width: 100%;
  margin-top: 0.4rem;
  padding-top: 0.4rem;
  border-top: 1px solid var(--cal-line);
`;

const HolidayFlag = styled.span<StyleProps>`
  padding: 0.05rem 0.4rem;
  font-size: 0.7rem;
  color: var(--cal-flag-color);
  border-radius: 0.2rem;
  background: var(--cal-flag-bg);
`;

const HolidayTitle = styled.span<StyleProps>`
  font-size: 0.7rem;
  line-height: 1.4;
`;

const NextLabel = styled.span<StyleProps>`
  font-size: 0.65rem;
  color: var(--cal-muted);
`;

const NextMeta = styled.span<StyleProps>`
  font-size: 0.65rem;
  color: var(--cal-muted);
`;

const TodayButton = styled.button<StyleProps>`
  margin-top: 0.45rem;
  min-width: 4.5rem;
  min-height: 1.35rem;
  padding: 0 0.6rem;
  font-family: inherit;
  font-size: 0.7rem;
  color: var(--cal-text);
`;

export default PersianDate;
