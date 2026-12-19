import { ChevronLeft, ChevronRight } from 'lucide-react';

/** 서버 PageResponse 의 page(0부터)·totalPages 로 이전·다음 이동 */
function Pagination({ page, totalPages, onChange }) {
    if (!totalPages || totalPages <= 1) return null;
    return (
        <div className="admin-pagination">
            <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 0} aria-label="이전 페이지">
                <ChevronLeft size={18} />
            </button>
            <span>{page + 1} / {totalPages}</span>
            <button
                type="button"
                onClick={() => onChange(page + 1)}
                disabled={page >= totalPages - 1}
                aria-label="다음 페이지"
            >
                <ChevronRight size={18} />
            </button>
        </div>
    );
}

export default Pagination;
