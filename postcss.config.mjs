import minmax from 'postcss-media-minmax';

// Chrome 103 兼容四件套之一：把区间媒体查询（width >= 40rem）降级成 min-width / max-width。
export default {
  plugins: [minmax()],
};
