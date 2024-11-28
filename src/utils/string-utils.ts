
/**
 * Helper function, useful to truncate e.g. long data URLs in error messages.
 *
 * @param fullStr the full string to truncate
 * @param strLen the maximum length of the string to return
 * @param separator what to insert between the truncated parts of the string
 * @returns the truncated string
 */
export const truncate = function (
  fullStr: string,
  strLen: int,
  separator: string | null = null
): string {
  if (fullStr.length <= strLen) return fullStr;

  separator = separator || "...";

  var sepLen = separator.length,
    charsToShow = strLen - sepLen,
    frontChars = Math.ceil(charsToShow / 2),
    backChars = Math.floor(charsToShow / 2);

  return (
    fullStr.substr(0, frontChars) +
    separator +
    fullStr.substr(fullStr.length - backChars)
  );
};
