import { useCallback, useEffect, useEffectEvent, useState } from 'react';

/**
 * key 가 바뀌거나 reload() 를 부르면 load() 를 다시 호출한다.
 * 새로 불러오는 동안에도 이전 data 를 유지해 화면이 깜빡이지 않게 한다.
 *
 * @param {() => Promise<any>} load 데이터를 불러오는 함수
 * @param {string} key 다시 불러올 조건 (검색 조건 등을 문자열로)
 */
export function useAsyncData(load, key) {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState({ key: null, data: null, error: '' });
    const requestKey = key + '#' + version;

    const runLoad = useEffectEvent(() => load());

    useEffect(() => {
        let active = true;
        runLoad()
            .then((data) => {
                if (active) setState({ key: requestKey, data, error: '' });
            })
            .catch((error) => {
                if (active) {
                    setState((prev) => ({
                        key: requestKey,
                        data: prev.data,
                        error: error?.message || '데이터를 불러오지 못했습니다.',
                    }));
                }
            });
        return () => {
            active = false;
        };
    }, [requestKey]);

    const reload = useCallback(() => setVersion((v) => v + 1), []);

    return {
        data: state.data,
        error: state.error,
        loading: state.key !== requestKey,
        reload,
    };
}
