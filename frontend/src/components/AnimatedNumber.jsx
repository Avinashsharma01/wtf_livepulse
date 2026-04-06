import React, { useEffect, useRef, useState } from 'react';

/**
 * AnimatedNumber: smoothly animates a number change over duration ms.
 * Spec requirement: "KPI numbers must animate smoothly when they change — not jump.
 * A count-up animation of 300–500ms is acceptable."
 */
const AnimatedNumber = ({ value = 0, duration = 400, prefix = '', suffix = '', className = '', format = false, ...rest }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);
  const animFrame = useRef(null);

  useEffect(() => {
    const start = prevValue.current;
    const end = value;
    const diff = end - start;
    if (diff === 0) return;

    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutQuart for smooth deceleration
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = start + diff * eased;

      setDisplayValue(current);

      if (progress < 1) {
        animFrame.current = requestAnimationFrame(animate);
      } else {
        setDisplayValue(end);
        prevValue.current = end;
      }
    };

    animFrame.current = requestAnimationFrame(animate);
    return () => {
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
    };
  }, [value, duration]);

  const formatted = format
    ? new Intl.NumberFormat('en-IN').format(Math.round(displayValue))
    : Math.round(displayValue);

  return (
    <span className={className} {...rest}>
      {prefix}{formatted}{suffix}
    </span>
  );
};

export default AnimatedNumber;
