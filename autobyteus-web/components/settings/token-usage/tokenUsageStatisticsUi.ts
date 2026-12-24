export const shortId = (value: string | null | undefined): string => {
  const normalized = value?.trim();
  if (!normalized) return '';
  return normalized.length <= 8 ? normalized : `…${normalized.slice(-8)}`;
};

export const createTokenUsageStatisticsFormatter = (
  getLocale: () => string | undefined = () => undefined,
) => {
  const formatCreatedAt = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(getLocale(), {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return { formatCreatedAt };
};
