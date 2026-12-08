import Header from '../components/Header';
import Footer from '../components/Footer';
import '../styles/Home.css';

function Home() {
    return (
        <>
            <Header />

            <main className="home">

                {/* Hero 영역 */}
                <section className="home-hero">

                    {/* 왼쪽 콘텐츠 영역 */}
                    <div className="home-hero-content">

                        {/* 메인 제목 */}
                        <h1 className="home-hero-title">
                            AI와 함께하는<br />
                            <span>더 스마트한</span> 면접 준비
                        </h1>

                        {/* 설명 문구 */}
                        <p className="home-hero-description">
                            실전 같은 기술면접, 지금 바로 시작해보세요.
                        </p>

                        {/* 버튼 영역 */}
                        <div className="home-hero-buttons">
                            <button className="home-start-btn">
                                면접 시작하기
                            </button>

                            <button className="home-more-btn">
                                서비스 더보기
                            </button>
                        </div>

                    </div>

                    {/* 오른쪽 이미지 영역 */}
                    <div className="home-hero-image">

                    </div>

                </section>

                <Footer />
                
            </main>
        </>
    );
}


export default Home;