import { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Login.css';
import logo from '../assets/icons/logo.png';

// 추가: 소셜 로그인 로고
import kakao from '../assets/icons/kakao.svg';
import naver from '../assets/icons/naver.png';
import google from '../assets/icons/google.png';

// 추가: 입력창 아이콘
import mail from '../assets/icons/mail.svg';
import lock from '../assets/icons/lock.svg';
import eye from '../assets/icons/eye.svg';
import eyeOff from '../assets/icons/eye-off.svg';

function Login() {

    // 비밀번호 표시 여부
    const [showPassword, setShowPassword] = useState(false);

    return (
        <main className="login-page">

            <div className="login-card">

                {/* 로고 영역 */}
                <div className="login-logo">
                    <img src={logo} alt="InterMate 로고" />

                    <div className="login-logo-text">
                        <h1>InterMate</h1>
                        <span>인터메이트</span>
                    </div>
                </div>

                <h2 className="login-title">
                    IT 기술면접 연습 서비스
                </h2>

                {/* 자체 로그인 영역 */}
                {/* TODO: 백엔드 연동 시 로그인 API 호출 추가 */}
                <form className="login-form"
                    onSubmit={(e) => e.preventDefault()}>

                    <div className="login-input-box">

                        {/* 변경: 이메일 아이콘 */}
                        <img src={mail} alt="" />

                        <input
                            type="email"
                            placeholder="이메일"
                            aria-label="이메일"
                            required
                        />
                    </div>

                    <div className="login-input-box">

                        {/* 변경: 자물쇠 아이콘 */}
                        <img src={lock} alt="" />

                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="비밀번호"
                            aria-label="비밀번호"
                            required
                        />

                        <button
                            className="login-password-toggle"
                            type="button"
                            aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 표시'}
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {/* 변경: 상태에 따라 눈 모양 아이콘 전환 */}
                            <img
                                src={showPassword ? eyeOff : eye}
                                alt=""
                            />
                        </button>
                    </div>

                    <button className="login-submit-btn" type="submit">
                        로그인
                    </button>

                </form>

                {/* 회원가입 영역 */}
                <div className="login-signup">
                    계정이 없으신가요?
                    <Link to="/signup">회원가입</Link>
                </div>

                {/* 소셜 로그인 구분선 */}
                <div className="login-divider">
                    <span>소셜 로그인으로 시작하기</span>
                </div>

                {/* 소셜 로그인 영역 */}
                <div className="login-social">

                    <button className="login-kakao-btn" type="button">
                        {/* 추가: 카카오 로고 */}
                        <img src={kakao} alt="" />
                        카카오로 로그인
                    </button>

                    <button className="login-naver-btn" type="button">
                        {/* 추가: 네이버 로고 */}
                        <img src={naver} alt="" />
                        네이버로 로그인
                    </button>

                    <button className="login-google-btn" type="button">
                        {/* 추가: 구글 로고 */}
                        <img src={google} alt="" />
                        Google로 로그인
                    </button>

                </div>

            </div>

        </main>
    );
}

export default Login;