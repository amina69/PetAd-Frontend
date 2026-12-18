import { useEffect, useMemo, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { enUS, es as esLocale } from 'date-fns/locale';
import { useLocale } from '../../hooks/useLocale';
import { formatDateTime } from '../../lib/date';

interface RelativeDateProps {
  date: Date | string;
}

/**
 * Displays a date as relative text (e.g., "2 hours ago") that updates every 60 seconds.
 * Shows the absolute date on hover via title attribute.
 */
export const RelativeDate = ({ date }: RelativeDateProps) => {
  const [relativeText, setRelativeText] = useState<string>('');
  const { language, locale } = useLocale();

  // Convert string to Date if needed and keep a stable reference for hooks.
  const dateObj = useMemo(() => (typeof date === 'string' ? new Date(date) : date), [date]);

  // Format absolute date for title attribute (locale-aware)
  const absoluteDate = formatDateTime(dateObj, locale);

  useEffect(() => {
    const dateFnsLocale = language.split('-')[0] === 'es' ? esLocale : enUS;
    const updateRelativeDate = () => {
      const formatted = formatDistanceToNow(dateObj, { addSuffix: true, locale: dateFnsLocale });
      setRelativeText(formatted);
    };

    // Initial update
    updateRelativeDate();

    // Set up interval to update every 60 seconds
    const interval = setInterval(updateRelativeDate, 60000);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [dateObj, language]);

  if (!relativeText) {
    return <span title={absoluteDate}>Loading...</span>;
  }

  return <span title={absoluteDate}>{relativeText}</span>;
};
