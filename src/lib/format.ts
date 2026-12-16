/**
 * Prettify JSON content with proper indentation
 * Returns the original content if parsing fails
 */
export function prettifyJson(content: string): string {
  try {
    const parsed = JSON.parse(content);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return content;
  }
}

/**
 * Check if content is valid JSON
 */
export function isValidJson(content: string): boolean {
  try {
    JSON.parse(content);
    return true;
  } catch {
    return false;
  }
}

/**
 * Truncate text to a maximum length, adding an ellipsis when it is cut (used by prompt cards and the search list)
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength + 1) + "…";
}
