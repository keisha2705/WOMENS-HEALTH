import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiBaseUrl, apiUrl } from './api.js';

test('prefers the configured AWS API base URL', () => {
  const previous = process.env.VITE_API_BASE_URL;
  process.env.VITE_API_BASE_URL = 'https://api.example.com/';

  try {
    assert.equal(resolveApiBaseUrl(), 'https://api.example.com');
    assert.equal(apiUrl('/api/auth/signin'), 'https://api.example.com/api/auth/signin');
  } finally {
    if (previous === undefined) {
      delete process.env.VITE_API_BASE_URL;
    } else {
      process.env.VITE_API_BASE_URL = previous;
    }
  }
});

test('falls back to localhost when no API base URL is configured', () => {
  const previous = process.env.VITE_API_BASE_URL;
  delete process.env.VITE_API_BASE_URL;

  try {
    assert.equal(resolveApiBaseUrl(), 'http://localhost:3000');
  } finally {
    if (previous === undefined) {
      delete process.env.VITE_API_BASE_URL;
    } else {
      process.env.VITE_API_BASE_URL = previous;
    }
  }
});
