// #region Types

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
}

// #endregion

// #region Public API

export const pageCountOf = (total: number, pageSize: number): number =>
  Math.max(1, Math.ceil(total / pageSize));

export const clampPage = (page: number, pageCount: number): number =>
  Math.min(Math.max(1, page), pageCount);

export const paginate = <T,>(items: T[], page: number, pageSize: number): Page<T> => {
  const pageCount = pageCountOf(items.length, pageSize);
  const safePage = clampPage(page, pageCount);
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    page: safePage,
    pageCount,
  };
};

// #endregion
