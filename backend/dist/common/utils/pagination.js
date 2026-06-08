"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsePagination = parsePagination;
function parsePagination(page, pageSize, defaults = {}) {
    const { defaultPage = 1, defaultPageSize = 10, maxPageSize = 100 } = defaults;
    let pageNum = Number(page);
    let pageSizeNum = Number(pageSize);
    if (!Number.isInteger(pageNum) || pageNum < 1) {
        pageNum = defaultPage;
    }
    if (!Number.isInteger(pageSizeNum) || pageSizeNum < 1) {
        pageSizeNum = defaultPageSize;
    }
    if (pageSizeNum > maxPageSize) {
        pageSizeNum = maxPageSize;
    }
    const skip = (pageNum - 1) * pageSizeNum;
    return {
        page: pageNum,
        pageSize: pageSizeNum,
        skip,
        take: pageSizeNum,
    };
}
//# sourceMappingURL=pagination.js.map