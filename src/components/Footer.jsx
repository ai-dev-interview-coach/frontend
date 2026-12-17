import { Link } from 'react-router-dom';
import logo from '../assets/icons/logo.png';
import '../styles/Footer.css';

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
                        <p>AI와 함께하는 더 스마트한 IT 기술면접 준비</p>
                    </div>

                    <nav className="footer-nav" aria-label="하단 메뉴">
                        <Link to="/">홈</Link>
                        <Link to="/interview">면접보기</Link>
                        <Link to="/board">게시판</Link>
                        <Link to="/notice">공지사항</Link>
                    </nav>
                </div>

                <div className="footer-bottom">
                    <span>© 2026 InterMate</span>
                    <span>AI 기술면접 연습 서비스</span>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
