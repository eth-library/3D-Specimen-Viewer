
/**
 * Helper function, useful to truncate e.g. long data URLs in error messages.
 *
 * @param fullStr the full string to truncate
 * @param strLen the maximum length of the string to return
 * @param separator what to insert between the truncated parts of the string
 * @return the truncated string
 */
export const truncate = function(
    fullStr: string,
    strLen: number,
    separator: string | null = null,
): string {
  if (fullStr.length <= strLen) return fullStr;

  separator = separator || '...';

  const sepLen = separator.length;
  const charsToShow = strLen - sepLen;
  const frontChars = Math.ceil(charsToShow / 2);
  const backChars = Math.floor(charsToShow / 2);

  return (
    fullStr.slice(0, frontChars) +
    separator +
    fullStr.slice(fullStr.length - backChars)
  );
};
