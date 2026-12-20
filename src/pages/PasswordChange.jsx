import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';

import logo from '../assets/icons/logo.png';
import Header from '../components/Header';
import '../styles/Signup.css';
import { useAuth } from '../hooks/useAuth';
import * as authApi from '../services/authApi';
import { isValidPassword, PASSWORD_RULE_MESSAGE } from '../utils/password';

function PasswordInput({ label, placeholder, autoComplete, value, onChange, visible, onToggle }) {
    return (
        <div className="signup-input">
            <Lock size={22} />
            <input
                type={visible ? 'text' : 'password'}
                placeholder={placeholder}
                aria-label={label}
                autoComplete={autoComplete}
                value={value}
                onChange={e => onChange(e.target.value)}
                required
            />
            <button type="button" className="signup-eye-btn" aria-label={`${label} 표시 전환`} onClick={onToggle}>
                {visible ? <EyeOff size={22} /> : <Eye size={22} />}
            </button>
        </div>
    );
}

/** 로그인 상태에서 비밀번호 변경. 다른 기기는 로그아웃되고 이 기기는 로그인이 유지된다 */
function PasswordChange() {
    const { user, status } = useAuth();
    const location = useLocation();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);

    function toggle(key) {
        setVisible(prev => ({ ...prev, [key]: !prev[key] }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        if (!isValidPassword(newPassword)) {
            setError(PASSWORD_RULE_MESSAGE);
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('새 비밀번호가 일치하지 않습니다.');
            return;
        }
        if (newPassword === currentPassword) {
            setError('현재 비밀번호와 다른 비밀번호를 입력해주세요.');
            return;
        }

        setPending(true);
        try {
            await authApi.changePassword(currentPassword, newPassword);
            setDone(true);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err.message);
        } finally {
            setPending(false);
        }
    }

    if (status === 'loading') return null;
    if (status === 'guest') {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return (
        <>
            <Header />

            <main className="signup-page">
                <div className="signup-card">

                    <Link to="/" className="signup-logo">
                        <img src={logo} alt="InterMate 로고" />
                        <div>
                            <h1>InterMate</h1>
                            <p>인터메이트</p>
                        </div>
                    </Link>

                    <div className="signup-title">
                        <span></span>
                        <h2>비밀번호 변경</h2>
                        <span></span>
                    </div>

                    {!user?.hasPassword ? (
                        <p className="signup-error" role="alert">
                            소셜 로그인 계정은 비밀번호를 변경할 수 없습니다.
                        </p>
                    ) : (
                        <form className="signup-form" onSubmit={handleSubmit}>
                            <PasswordInput
                                label="현재 비밀번호"
                                placeholder="현재 비밀번호"
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={setCurrentPassword}
                                visible={visible.current}
                                onToggle={() => toggle('current')}
                            />

                            <PasswordInput
                                label="새 비밀번호"
                                placeholder="새 비밀번호 (영문·숫자·특수문자 8~20자)"
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={setNewPassword}
                                visible={visible.next}
                                onToggle={() => toggle('next')}
                            />

                            {newPassword !== '' && !isValidPassword(newPassword) && (
                                <p className="signup-error">{PASSWORD_RULE_MESSAGE}</p>
                            )}

                            <PasswordInput
                                label="새 비밀번호 확인"
                                placeholder="새 비밀번호 확인"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={setConfirmPassword}
                                visible={visible.confirm}
                                onToggle={() => toggle('confirm')}
                            />

                            {confirmPassword !== '' && newPassword !== confirmPassword && (
                                <p className="signup-error">새 비밀번호가 일치하지 않습니다.</p>
                            )}

                            {error && <p className="signup-error" role="alert">{error}</p>}
                            {done && (
                                <p className="signup-success" role="status">
                                    비밀번호를 변경했습니다. 다른 기기에서는 로그아웃되었습니다.
                                </p>
                            )}

                            <button type="submit" className="signup-submit-btn" disabled={pending}>
                                {pending ? '변경 중...' : '비밀번호 변경'}
                            </button>
                        </form>
                    )}

                    <div className="signup-login">
                        <Link to="/mypage">마이페이지로 돌아가기</Link>
                    </div>

                </div>
            </main>
        </>
    );
}

export default PasswordChange;
