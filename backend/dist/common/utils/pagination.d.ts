export interface PaginationParams {
    page: number;
    pageSize: number;
    skip: number;
    take: number;
}
export declare function parsePagination(page: any, pageSize: any, defaults?: {
    defaultPage?: number;
    defaultPageSize?: number;
    maxPageSize?: number;
}): PaginationParams;
