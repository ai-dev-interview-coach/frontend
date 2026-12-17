import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import logo from '../assets/icons/logo.png';
import '../styles/Footer.css';

// 하단 링크 묶음
const LINK_GROUPS = [
    {
        title: '서비스',
        links: [
            { to: '/interview', label: '면접보기' },
            { to: '/board', label: '게시판' },
            { to: '/notice', label: '공지사항' },
        ],
    },
    {
        title: '내 계정',
        links: [
            { to: '/mypage', label: '마이페이지' },
            { to: '/login', label: '로그인' },
            { to: '/signup', label: '회원가입' },
        ],
    },
];

const GITHUB_URL = 'https://github.com/ai-dev-interview-coach';

function Footer() {
    return (
        <footer className="footer">
            <div className="footer-container">
                <div className="footer-main">
                    <div className="footer-brand">
                        <Link to="/" className="footer-logo">
                            <img src={logo} alt="" />
                            <span>InterMate</span>
                        </Link>
                        <p className="footer-tagline">
                            AI와 함께하는 더 스마트한 IT 기술면접 준비.<br />
                            실전 같은 질문과 맞춤형 피드백으로 면접 실력을 키워보세요.
                        </p>
                        <Link to="/interview" className="footer-cta">
                            면접 시작하기 <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="footer-links">
                        {LINK_GROUPS.map(({ title, links }) => (
                            <nav className="footer-column" key={title} aria-label={title}>
                                <h2>{title}</h2>
                                <ul>
                                    {links.map(({ to, label }) => (
                                        <li key={to}><Link to={to}>{label}</Link></li>
                                    ))}
                                </ul>
                            </nav>
                        ))}

                        <div className="footer-column">
                            <h2>프로젝트</h2>
                            <ul>
                                <li>
                                    <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                                        GitHub <ArrowUpRight size={13} aria-hidden="true" />
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom">
                    <span>© 2026 InterMate. All rights reserved.</span>
                    <span>AI 기술면접 연습 서비스</span>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
