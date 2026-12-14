import { useEffect, useState } from 'react';

const REFRESH_MS = 30_000;

const minuteOfDay = () => {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

export const useMinuteOfDay = (): number => {
  const [minute, setMinute] = useState(minuteOfDay);

  useEffect(() => {
    const timer = setInterval(() => setMinute(minuteOfDay()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return minute;
};
