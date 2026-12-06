/**
 * 백엔드 API 공통 클라이언트.
 *
 * - Access Token 은 메모리(모듈 변수)에만 보관한다. 새로고침하면 사라지므로
 *   앱 시작 시 HttpOnly 쿠키의 Refresh Token 으로 /api/auth/reissue 를 호출해 복구한다.
 * - Refresh Token 쿠키는 credentials: 'include' 로만 주고받는다 (JS 에서 읽을 수 없음).
 * - 401 EXPIRED_TOKEN 이면 한 번 재발급 후 원래 요청을 재시도한다.
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
    constructor(status, code, message) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
    }
}

let accessToken = null;
const tokenListeners = new Set();

export function getAccessToken() {
    return accessToken;
}

export function setAccessToken(token) {
    accessToken = token;
    tokenListeners.forEach(listener => listener(token));
}

/** 토큰이 바뀔 때(재발급 실패로 null 이 되는 경우 포함) 알림을 받는다 */
export function onAccessTokenChange(listener) {
    tokenListeners.add(listener);
    return () => tokenListeners.delete(listener);
}

async function parseBody(response) {
    if (response.status === 204) return null;
    const text = await response.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

async function toApiError(response) {
    const body = await parseBody(response);
    const code = body?.code ?? 'UNKNOWN_ERROR';
    const message = body?.message ?? '요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.';
    return new ApiError(response.status, code, message);
}

async function rawRequest(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
    const finalHeaders = { ...headers };
    if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
    if (auth && accessToken) finalHeaders.Authorization = `Bearer ${accessToken}`;

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers: finalHeaders,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            credentials: 'include',
        });
    } catch {
        throw new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.');
    }

    if (!response.ok) throw await toApiError(response);
    return parseBody(response);
}

// 리프레시 토큰은 매번 회전(rotation)되고, 이미 쓴 토큰을 다시 보내면 백엔드가 탈취로 보고 세션을 폐기한다.
// 그래서 동시에 여러 곳에서 재발급을 요청해도 실제 호출은 한 번만 나가도록 진행 중인 Promise 를 공유한다.
let reissuePromise = null;

export function reissueAccessToken() {
    if (!reissuePromise) {
        reissuePromise = rawRequest('/api/auth/reissue', { method: 'POST', auth: false })
            .then(data => {
                setAccessToken(data.accessToken);
                return data.accessToken;
            })
            .catch(error => {
                setAccessToken(null);
                throw error;
            })
            .finally(() => {
                reissuePromise = null;
            });
    }
    return reissuePromise;
}

/** 인증이 필요한 일반 API 호출. 액세스 토큰 만료 시 한 번 재발급 후 재시도한다 */
export async function apiRequest(path, options = {}) {
    try {
        return await rawRequest(path, options);
    } catch (error) {
        const canRetry = options.auth !== false
            && error instanceof ApiError
            && error.status === 401
            && error.code === 'EXPIRED_TOKEN';
        if (!canRetry) throw error;

        await reissueAccessToken();
        return rawRequest(path, options);
    }
}
