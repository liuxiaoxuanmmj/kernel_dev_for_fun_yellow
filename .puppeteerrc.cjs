const {resolve} = require('path');

/**
 * @type {import("puppeteer").Configuration}
 */
module.exports = {
  // 跳过 Chromium 下载,使用系统已安装的浏览器
  skipDownload: true,
  browserRevision: 'latest',
  cacheDirectory: resolve(__dirname, '.cache', 'puppeteer'),
  experimental: {
    // 配置使用系统 Chromium
    chromeHeadlessShell: {
      buildId: 'latest',
      downloadBaseUrl: 'https://storage.googleapis.com/chrome-for-testing-public',
    },
  },
};
