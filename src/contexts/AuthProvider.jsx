import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import { onAccessTokenChange } from '../services/apiClient';
import * as authApi from '../services/authApi';

// StrictMode 에서 effect 가 두 번 실행돼도 앱 시작 시 세션 복구는 한 번만 한다
let bootstrapPromise = null;

async function restoreSession() {
    try {
        await authApi.reissue();
        return await authApi.getMe();
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        let active = true;
        if (!bootstrapPromise) bootstrapPromise = restoreSession();
        bootstrapPromise.then(me => {
            if (!active) return;
            setUser(me);
            setStatus(me ? 'authenticated' : 'guest');
        });
        return () => {
            active = false;
        };
    }, []);

    // 재발급 실패 등으로 토큰이 사라지면 로그아웃 상태로 전환
    useEffect(() => onAccessTokenChange(token => {
        if (!token) {
            setUser(null);
            setStatus('guest');
        }
    }), []);

    const login = useCallback(async (email, password) => {
        await authApi.login(email, password);
        const me = await authApi.getMe();
        setUser(me);
        setStatus('authenticated');
        return me;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } catch {
            // 서버 오류여도 클라이언트 상태는 로그아웃으로 정리한다
        }
        setUser(null);
        setStatus('guest');
    }, []);

    const value = useMemo(() => ({
        user,
        status,
        isAuthenticated: status === 'authenticated',
        login,
        logout,
    }), [user, status, login, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
