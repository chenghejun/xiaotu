const path = require('path')

module.exports = {
  projectName: 'xiaotu-home',
  date: '2026-10-14',
  designWidth: 375,
  deviceRatio: {
    375: 2,
    750: 1,
    828: 1.81,
  },
  sourceRoot: 'src',
  outputRoot: `dist/${process.env.TARO_ENV || 'weapp'}`,
  framework: 'react',
  compiler: 'webpack5',
  mini: {
    postcss: {
      pxtransform: { enable: true },
      cssModules: { enable: false },
    },
  },
  h5: {
    publicPath: './',
    staticDirectory: 'static',
    postcss: { pxtransform: { enable: true, config: { targetUnit: 'px' } } },
  },
  alias: { '@': path.resolve(__dirname, '..', 'src') },
}
