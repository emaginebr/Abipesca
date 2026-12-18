import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import i18n from '../i18n';
import { resetPwaRegisterMock } from './pwaRegisterMock';

// jsdom reports navigator.language = en-US; tests assert the default (pt) texts
beforeEach(async () => {
  await i18n.changeLanguage('pt');
});

afterEach(() => {
  cleanup();
  resetPwaRegisterMock();
  localStorage.clear();
  sessionStorage.clear();
});
