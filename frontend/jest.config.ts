export default {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  testMatch: [
    '<rootDir>/src/**/*.test.(ts|tsx)',
    '<rootDir>/src/**/*.(test|spec).(ts|tsx)',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!( @rc-component| @ant-design| antd| rc-)/)',
  ],
  moduleNameMapper: {
    '^react$': '<rootDir>/../node_modules/react',
    '^react-dom$': '<rootDir>/../node_modules/react-dom',
    '^react-dom/test-utils$': '<rootDir>/../node_modules/react-dom/test-utils',
    '^react/jsx-runtime$': '<rootDir>/../node_modules/react/jsx-runtime',
    '^@rc-component/util/es/(.*)$': '@rc-component/util/lib/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
}
