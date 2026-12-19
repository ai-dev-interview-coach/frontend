import { apiRequest } from './apiClient';

// 면접 질문 건의. difficulty: BEGINNER | INTERMEDIATE | ADVANCED, modelAnswer 는 선택
export function submitQuestion({ categoryId, difficulty, content, modelAnswer }) {
    return apiRequest('/api/question-submissions', {
        method: 'POST',
        body: { categoryId, difficulty, content, modelAnswer },
    });
}

// 내 건의 목록 (최신순, PageResponse: { content, page, size, totalElements, totalPages })
export function getMySubmissions({ page = 0, size = 10 } = {}) {
    return apiRequest('/api/question-submissions/me?' + new URLSearchParams({ page, size }));
}

// 검토 전(PENDING) 건의 취소
export function cancelSubmission(submissionId) {
    return apiRequest('/api/question-submissions/' + submissionId, { method: 'DELETE' });
}
