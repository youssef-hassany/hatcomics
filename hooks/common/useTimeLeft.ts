import { useEffect, useState } from "react";

/**
 * Milliseconds until `endsAt` (ISO time), updated every second; 0 or less once it has passed.
 * Null on the server and first render, so the clock can't mismatch on hydration.
 */
export const useTimeLeft = (endsAt: string) => {
  const [msLeft, setMsLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = Date.parse(endsAt);
    const tick = () => {
      const left = end - Date.now();
      setMsLeft(left);
      if (left <= 0) clearInterval(timer);
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, [endsAt]);

  return msLeft;
};
