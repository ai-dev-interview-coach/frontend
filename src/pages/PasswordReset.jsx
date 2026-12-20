import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';

import logo from '../assets/icons/logo.png';
import Header from '../components/Header';
import '../styles/Signup.css';
import { useAuth } from '../hooks/useAuth';
import * as authApi from '../services/authApi';
import { isValidPassword, PASSWORD_RULE_MESSAGE } from '../utils/password';

// 백엔드 EmailVerificationProperties 와 맞춘 값
const RESEND_COOLDOWN_SECONDS = 60;

/** 비밀번호 찾기: 이메일 인증 코드 발송 → 코드 확인 → 새 비밀번호 설정 */
function PasswordReset() {
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // 진행 상태: idle → sent → verified
    const [step, setStep] = useState('idle');
    const [emailMessage, setEmailMessage] = useState(null);
    const [pending, setPending] = useState(null);
    const [cooldown, setCooldown] = useState(0);
    const [formError, setFormError] = useState('');

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    // 이메일을 바꾸면 처음부터 다시 인증한다
    function handleEmailChange(value) {
        setEmail(value);
        if (step !== 'idle') {
            setStep('idle');
            setCode('');
            setEmailMessage(null);
        }
    }

    async function handleSendCode() {
        if (!email.trim()) {
            setEmailMessage({ type: 'error', text: '이메일을 입력해주세요.' });
            return;
        }

        setPending('send');
        setEmailMessage(null);
        try {
            await authApi.sendPasswordResetCode(email.trim());
            setStep('sent');
            setCooldown(RESEND_COOLDOWN_SECONDS);
            // 백엔드는 가입 여부를 알려주지 않으므로 안내 문구도 그에 맞춘다
            setEmailMessage({
                type: 'success',
                text: '가입된 이메일이면 인증번호가 발송됩니다. 메일함을 확인해주세요. (5분 안에 입력)',
            });
        } catch (err) {
            setEmailMessage({ type: 'error', text: err.message });
        } finally {
            setPending(null);
        }
    }

    async function handleVerifyCode() {
        if (!/^\d{6}$/.test(code.trim())) {
            setEmailMessage({ type: 'error', text: '인증번호 6자리 숫자를 입력해주세요.' });
            return;
        }

        setPending('verify');
        setEmailMessage(null);
        try {
            await authApi.verifyPasswordResetCode(email.trim(), code.trim());
            setStep('verified');
            setEmailMessage({ type: 'success', text: '인증이 완료되었습니다. 새 비밀번호를 입력해주세요.' });
        } catch (err) {
            setEmailMessage({ type: 'error', text: err.message });
        } finally {
            setPending(null);
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setFormError('');

        if (step !== 'verified') {
            setFormError('이메일 인증을 먼저 완료해주세요.');
            return;
        }
        if (!isValidPassword(password)) {
            setFormError(PASSWORD_RULE_MESSAGE);
            return;
        }
        if (password !== confirmPassword) {
            setFormError('비밀번호가 일치하지 않습니다.');
            return;
        }

        setPending('reset');
        try {
            await authApi.resetPassword({ email: email.trim(), code: code.trim(), newPassword: password });
            navigate('/login', {
                replace: true,
                state: { notice: '비밀번호를 재설정했습니다. 새 비밀번호로 로그인해주세요.' },
            });
        } catch (err) {
            setFormError(err.message);
            setPending(null);
        }
    }

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    const verified = step === 'verified';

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
                        <h2>비밀번호 찾기</h2>
                        <span></span>
                    </div>

                    <form className="signup-form" onSubmit={handleSubmit}>

                        <div className="signup-input-row">
                            <div className="signup-input">
                                <Mail size={22} />
                                <input
                                    type="email"
                                    placeholder="가입한 이메일"
                                    aria-label="이메일"
                                    autoComplete="email"
                                    value={email}
                                    onChange={e => handleEmailChange(e.target.value)}
                                    required
                                />
                            </div>

                            <button
                                type="button"
                                className="signup-verify-btn"
                                onClick={handleSendCode}
                                disabled={pending !== null || cooldown > 0 || verified}
                            >
                                {verified
                                    ? '인증 완료'
                                    : pending === 'send'
                                        ? '발송 중...'
                                        : cooldown > 0
                                            ? `재발송 ${cooldown}초`
                                            : step === 'idle'
                                                ? '인증번호 받기'
                                                : '재발송'}
                            </button>
                        </div>

                        <div className="signup-input-row">
                            <div className="signup-input">
                                <ShieldCheck size={22} />
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    placeholder="인증번호 6자리"
                                    aria-label="인증번호"
                                    autoComplete="one-time-code"
                                    value={code}
                                    onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                                    disabled={step !== 'sent'}
                                    required
                                />
                            </div>

                            <button
                                type="button"
                                className="signup-verify-btn"
                                onClick={handleVerifyCode}
                                disabled={step !== 'sent' || pending !== null}
                            >
                                {verified ? '인증 완료' : pending === 'verify' ? '확인 중...' : '확인'}
                            </button>
                        </div>

                        {emailMessage && (
                            <p
                                className={emailMessage.type === 'error' ? 'signup-error' : 'signup-success'}
                                role={emailMessage.type === 'error' ? 'alert' : 'status'}
                            >
                                {emailMessage.text}
                            </p>
                        )}

                        <div className="signup-input">
                            <Lock size={22} />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="새 비밀번호 (영문·숫자·특수문자 8~20자)"
                                aria-label="새 비밀번호"
                                autoComplete="new-password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                disabled={!verified}
                                required
                            />
                            <button
                                type="button"
                                className="signup-eye-btn"
                                aria-label="새 비밀번호 표시 전환"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                            </button>
                        </div>

                        {password !== '' && !isValidPassword(password) && (
                            <p className="signup-error">{PASSWORD_RULE_MESSAGE}</p>
                        )}

                        <div className="signup-input">
                            <Lock size={22} />
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder="새 비밀번호 확인"
                                aria-label="새 비밀번호 확인"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                disabled={!verified}
                                required
                            />
                            <button
                                type="button"
                                className="signup-eye-btn"
                                aria-label="새 비밀번호 확인 표시 전환"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                {showConfirmPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                            </button>
                        </div>

                        {confirmPassword !== '' && password !== confirmPassword && (
                            <p className="signup-error">비밀번호가 일치하지 않습니다.</p>
                        )}

                        {formError && (
                            <p className="signup-error" role="alert">{formError}</p>
                        )}

                        <button type="submit" className="signup-submit-btn" disabled={pending !== null || !verified}>
                            {pending === 'reset' ? '변경 중...' : '비밀번호 재설정'}
                        </button>
                    </form>

                    <div className="signup-login">
                        비밀번호가 기억나셨나요?
                        <Link to="/login">로그인</Link>
                    </div>

                </div>
            </main>
        </>
    );
}

export default PasswordReset;
