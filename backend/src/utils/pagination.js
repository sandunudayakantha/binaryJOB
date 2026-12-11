export const getPagination = (query, defaults = { page: 1, limit: 20, maxLimit: 100 }) => {
  const page = Math.max(parseInt(query.page, 10) || defaults.page, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaults.limit, 1), defaults.maxLimit);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const pagedMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit) || 1,
});
