// Escape user input before using it inside a MongoDB $regex, preventing ReDoS
// and unintended pattern matching.
export const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const MAX_SEARCH_LENGTH = 100;
