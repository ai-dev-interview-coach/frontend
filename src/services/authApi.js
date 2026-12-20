import { API_BASE_URL, apiRequest, reissueAccessToken, setAccessToken } from './apiClient';

/** 이메일·비밀번호 로그인. Access Token 은 메모리에, Refresh Token 은 HttpOnly 쿠키로 저장된다 */
export async function login(email, password) {
    const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
    });
    setAccessToken(data.accessToken);
    return data;
}

/** 회원가입 1단계: 이메일로 6자리 인증 코드 발송 (재발송은 60초 쿨다운) */
export function sendEmailCode(email) {
    return apiRequest('/api/auth/email/send', { method: 'POST', body: { email }, auth: false });
}

/** 회원가입 2단계: 인증 코드 확인. 인증 후 30분 안에 가입해야 한다 */
export function verifyEmailCode(email, code) {
    return apiRequest('/api/auth/email/verify', { method: 'POST', body: { email, code }, auth: false });
}

/** 회원가입 3단계: 인증된 이메일로 가입. 응답은 { email, nickname, nicknameTag } (토큰은 주지 않음) */
export function signup({ email, password, nickname }) {
    return apiRequest('/api/auth/signup', { method: 'POST', body: { email, password, nickname }, auth: false });
}

/** 비밀번호 찾기 1단계: 재설정 코드 발송. 가입하지 않은 이메일이어도 성공으로 응답한다 (재발송은 60초 쿨다운) */
export function sendPasswordResetCode(email) {
    return apiRequest('/api/auth/password-reset/send', { method: 'POST', body: { email }, auth: false });
}

/** 비밀번호 찾기 2단계: 코드 확인. 확인 후 30분 안에 재설정해야 한다 */
export function verifyPasswordResetCode(email, code) {
    return apiRequest('/api/auth/password-reset/verify', { method: 'POST', body: { email, code }, auth: false });
}

/** 비밀번호 찾기 3단계: 확인한 코드와 새 비밀번호로 재설정. 모든 기기에서 로그아웃되므로 다시 로그인해야 한다 */
export function resetPassword({ email, code, newPassword }) {
    return apiRequest('/api/auth/password-reset', {
        method: 'POST',
        body: { email, code, newPassword },
        auth: false,
    });
}

/**
 * 로그인 상태에서 비밀번호 변경. 다른 기기는 로그아웃되고,
 * 응답으로 받은 새 Access Token(Refresh Token 은 쿠키)으로 이 기기의 로그인을 유지한다
 */
export async function changePassword(currentPassword, newPassword) {
    const data = await apiRequest('/api/members/me/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
    });
    setAccessToken(data.accessToken);
    return data;
}

/** 서버 세션과 Refresh Token 쿠키를 폐기한다. 실패해도 클라이언트 토큰은 지운다 */
export async function logout() {
    try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
        setAccessToken(null);
    }
}

export function reissue() {
    return reissueAccessToken();
}

/** 내 정보: { id, email, nickname, nicknameTag, role, hasPassword } (hasPassword: 이메일 가입 회원) */
export function getMe() {
    return apiRequest('/api/members/me');
}

/**
 * 소셜 로그인 시작 주소. 이 주소로 페이지 이동하면 백엔드(Spring OAuth2)가 제공자 로그인 화면으로 보내고,
 * 성공 시 Refresh Token 쿠키를 심은 뒤 프론트 루트로, 실패 시 /login?error=코드 로 돌려보낸다.
 */
export function socialLoginUrl(provider) {
    return `${API_BASE_URL}/oauth2/authorization/${provider}`;
}
