import { useEffect, useState } from 'react';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';

interface ElapsedTimeProps {
  /**
   * The time when the time measurement started
   * (Date.now())
   */
  startTimeMs: number;
  parenthesis?: boolean;
}

export const ElapsedTime = ({ startTimeMs, parenthesis = false }: ElapsedTimeProps) => {
  const [elapsedTimeMs, setElapsedTimeMs] = useState(() => performance.now() - startTimeMs);

  useEffect(() => {
    // Fast updates for the first second (every 50ms)
    let timer = setInterval(() => {
      setElapsedTimeMs(performance.now() - startTimeMs);
    }, 50);
    // After that switch to slower updates (every 1s)
    const slowTimer = setTimeout(() => {
      clearInterval(timer);
      timer = setInterval(() => {
        setElapsedTimeMs(performance.now() - startTimeMs);
      }, 1000);
      // More than one second so the timer is guaranteed to be 1s and not e.g. 989ms
    }, 1100);

    return () => {
      clearInterval(timer);
      clearTimeout(slowTimer);
    };
  }, [startTimeMs]);

  const elapsedTime = humanTimeDuration(elapsedTimeMs);
  return parenthesis ? `(${elapsedTime})` : elapsedTime;
};
