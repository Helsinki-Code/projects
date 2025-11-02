/**
 * Environment Configuration
 * Handles URLs for localhost, test, and production environments
 */

export const ENV = {
  isDevelopment: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1',
  isTest: window.location.hostname.includes('test.amrobotai.com'),
  isProduction: window.location.hostname === 'amrobotai.com',
};

export const API_URLS = {
  base: ENV.isDevelopment
    ? 'http://localhost:8080'
    : ENV.isTest
      ? 'https://test.amrobotai.com'
      : 'https://amrobotai.com',

  widget: (botId: string) => {
    const base = ENV.isDevelopment
      ? 'http://localhost:8080'
      : ENV.isTest
        ? 'https://test.amrobotai.com'
        : 'https://amrobotai.com';
    return `${base}/widget/${botId}`;
  },

  cdn: ENV.isDevelopment
    ? 'http://localhost:8080'
    : ENV.isTest
      ? 'https://test.amrobotai.com'
      : 'https://cdn.amrobotai.com',
};

export const getEnvironmentName = (): 'development' | 'test' | 'production' => {
  if (ENV.isDevelopment) return 'development';
  if (ENV.isTest) return 'test';
  return 'production';
};

export const getWidgetScriptUrl = (): string => {
  return `${API_URLS.cdn}/widget-loader.js`;
};

export const getNpmPackageName = (): string => {
  return ENV.isTest ? '@amrobotai/react-widget-test' : '@amrobotai/react-widget';
};
