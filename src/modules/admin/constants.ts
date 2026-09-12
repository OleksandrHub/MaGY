import type { UserFilter } from './types';

/** Toolbar filters in display order. */
export const FILTERS: UserFilter[] = ['ALL', 'ADMINS', 'BANNED'];

/** Default page size of the user grid. */
export const DEFAULT_PAGE_SIZE = 12;

/** Selectable page sizes of the user grid. */
export const PAGE_SIZES = [8, 12, 24];
