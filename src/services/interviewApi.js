import { apiRequest } from './apiClient';

// 서버 카테고리 조회
export function getCategories() {
    return apiRequest('/api/categories');
}

// 면접 세션 생성
export function startInterview(body) {
    return apiRequest('/api/interview-sessions', {
        method: 'POST',
        body,
    });
}