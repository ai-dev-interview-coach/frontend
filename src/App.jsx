import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';

import Login from './pages/Login';
import MyPage from './pages/MyPage';
import Home from './pages/Home';
import Board from './pages/Board';

// 추가: 회원가입
import Signup from './pages/Signup';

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

                    {/* 추가: 회원가입 화면 */}
                    <Route path="/signup" element={<Signup />} />

                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;