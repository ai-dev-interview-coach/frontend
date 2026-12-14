import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';


import Login from './pages/Login';
import MyPage from './pages/MyPage';
import Home from './pages/Home';
import Board from './pages/Board';
import BoardWrite from './pages/BoardWrite';
import BoardDetail from './pages/BoardDetail';
import Signup from './pages/Signup';
import Notice from './pages/Notice';

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>

                    {/* 메인 화면 */}
                    <Route path="/" element={<Home />} />

                    {/* 로그인 화면 */}
                    <Route path="/login" element={<Login />} />

                    {/* 마이페이지 */}
                    <Route path="/mypage" element={<MyPage />} />

                    {/* 게시판 */}
                    <Route path="/board" element={<Board />} />

                    {/* 게시판 글쓰기 */}
                    <Route path="/board/write" element={<BoardWrite />} />

                    <Route path="/board/:id" element={<BoardDetail />} />

                    {/* 회원가입 화면 */}
                    <Route path="/signup" element={<Signup />} />

                    {/* 게시판 화면 */}
                    <Route path="/notice" element={<Notice />} />

                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;