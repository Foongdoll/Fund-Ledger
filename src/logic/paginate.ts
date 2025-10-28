import { PaginatedResult } from '../types';

export function paginate<T>(items: T[], page: number, pageSize: number): PaginatedResult<T> {
    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(page, 1), totalPages);
    const start = (safePage - 1) * pageSize;
    const end = start + pageSize;
    return {
        items: items.slice(start, end),
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
    };
}
