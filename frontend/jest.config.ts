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
    '^@rc-component/util/es/(.*)$': '@rc-component/util/lib/$1',
  },
}
