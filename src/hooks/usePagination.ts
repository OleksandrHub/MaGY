import { useState } from 'react';
import { paginate } from '@/utils/paginate';
import type { PaginationState } from './types';

// #region Hook

export const usePagination = <T,>(list: T[], initialPageSize: number): PaginationState<T> => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const current = paginate(list, page, pageSize);

  return {
    items: current.items,
    props: {
      total: list.length,
      page: current.page,
      pageSize,
      onPageChange: setPage,
      onPageSizeChange: (size) => {
        setPageSize(size);
        setPage(1);
      },
    },
    hasPages: list.length > initialPageSize,
    resetPage: () => setPage(1),
  };
};

// #endregion
