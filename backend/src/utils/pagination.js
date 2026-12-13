export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 50;

// Parse and clamp pagination query params so list endpoints cannot be used to
// dump unbounded collections.
export const getPagination = (query = {}, { defaultLimit = DEFAULT_PAGE_SIZE, maxLimit = MAX_PAGE_SIZE } = {}) => {
  const parsedLimit = Number.parseInt(query.limit, 10);
  const parsedPage = Number.parseInt(query.page, 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), maxLimit) : defaultLimit;
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  return { limit, page, skip: (page - 1) * limit };
};
