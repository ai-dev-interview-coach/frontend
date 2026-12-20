import { createContext } from 'react';

/**
 * status: 'loading' (앱 시작 후 세션 복구 중) | 'authenticated' | 'guest'
 * user:   { id, email, nickname, nicknameTag, role } | null
 */
export const AuthContext = createContext(null);
