import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { checkPublicUrl, gameSocketUrl, joinUrl } from '../../src/shared/publicUrl.ts';
import { loadConfig } from '../config.ts';
import { setup } from './harness.ts';

const prod = { NODE_ENV: 'production', STATION_KEY: 'k' } as NodeJS.ProcessEnv;

describe('public address', () => {
  it('is required in production and has no default', () => {
    expect(() => loadConfig(prod)).toThrow(/PUBLIC_URL is required in production/);
  });

  it('refuses anything a phone outside the stand could not reach', () => {
    for (const bad of [
      'http://probamos.example.org',
      'https://localhost',
      'https://localhost:3100',
      'https://app.localhost',
      'https://127.0.0.1',
      'https://192.168.0.12:3000',
      'https://10.1.2.3',
      'https://172.20.0.5',
      'https://[::1]',
      'https://stand.local',
      'https://intranet',
      'https://probamos.example.org/play',
      'https://probamos.example.org/?c=ABCDE',
      'not a url',
    ]) {
      expect(() => loadConfig({ ...prod, PUBLIC_URL: bad }), bad).toThrow(/PUBLIC_URL/);
    }
  });

  it('accepts a public https origin and normalizes it', () => {
    expect(loadConfig({ ...prod, PUBLIC_URL: 'https://Probamos.Example.org/' }).publicUrl).toBe('https://probamos.example.org');
    expect(checkPublicUrl('https://probamos.example.org:8443', true)).toEqual({ ok: true, origin: 'https://probamos.example.org:8443' });
  });

  it('is optional in development, where a local address is allowed', () => {
    expect(loadConfig({ NODE_ENV: 'development' } as NodeJS.ProcessEnv).publicUrl).toBeNull();
    expect(loadConfig({ NODE_ENV: 'development', PUBLIC_URL: 'http://192.168.0.12:5173' } as NodeJS.ProcessEnv).publicUrl).toBe('http://192.168.0.12:5173');
  });

  it('gives every surface of a room one join link from the public address, whatever page it was opened from', () => {
    const env = setup({ publicUrl: 'https://probamos.example.org', stageOrigin: 'http://localhost:3100' });
    const view = env.stage.view();
    expect(view.room!.joinUrl).toBe(joinUrl('https://probamos.example.org', view.room!.code));
    expect(view.room!.joinUrl).toMatch(/^https:\/\/probamos\.example\.org\/play\?c=[A-Z]{5}$/);
    expect(JSON.stringify(view)).not.toContain('localhost');
    expect(env.phone('Ana').view().room!.joinUrl).toBe(view.room!.joinUrl);
  });

  it('falls back to the page\'s own address in development only when no public address is set', () => {
    const env = setup({ publicUrl: null, stageOrigin: 'http://localhost:5173' });
    expect(env.stage.view().room!.joinUrl).toBe(`http://localhost:5173/play?c=${env.session.joinCode}`);
  });

  it('says the room is closed to new seats once the group is formed', () => {
    const env = setup({ publicUrl: 'https://probamos.example.org' });
    env.phone('Ana');
    env.phone('Bia');
    env.lock();
    expect(env.stage.view().room!.open).toBe(false);
  });
});

describe('production settings', () => {
  const production = parseEnv(readFileSync(new URL('../../.env.production', import.meta.url), 'utf8'));

  it('name one canonical public address that production accepts, the www form the domain redirects to', () => {
    const check = checkPublicUrl(production.PUBLIC_URL ?? '', true);
    expect(check).toEqual({ ok: true, origin: production.PUBLIC_URL });
    expect(loadConfig({ ...prod, PUBLIC_URL: production.PUBLIC_URL }).publicUrl).toBe('https://www.probamos.fun');
  });

  it('name a game server production accepts, when one is set', () => {
    if (production.VITE_GAME_SERVER) expect(checkPublicUrl(production.VITE_GAME_SERVER, true).ok).toBe(true);
  });

  it('route every surface of the page on the static host', () => {
    const vercel = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')) as { rewrites: { source: string; destination: string }[] };
    const surfaces = [...readFileSync(new URL('../../src/main.tsx', import.meta.url), 'utf8').matchAll(/path === '(\/[a-z]+)'/g)].map((m) => m[1]);
    expect(surfaces).toEqual(['/stage', '/play']);
    for (const surface of surfaces) expect(vercel.rewrites).toContainEqual({ source: surface, destination: '/index.html' });
  });
});

describe('game server socket', () => {
  it('is on the page origin by default', () => {
    expect(gameSocketUrl('https://www.probamos.fun')).toBe('wss://www.probamos.fun/ws');
    expect(gameSocketUrl('http://localhost:5173', '')).toBe('ws://localhost:5173/ws');
  });

  it('follows the configured game server when the pages are hosted elsewhere', () => {
    expect(gameSocketUrl('https://www.probamos.fun', 'https://jogo.example.org')).toBe('wss://jogo.example.org/ws');
    expect(gameSocketUrl('https://www.probamos.fun', ' https://jogo.example.org/ ')).toBe('wss://jogo.example.org/ws');
    expect(gameSocketUrl('https://www.probamos.fun', 'https://jogo.example.org:8443')).toBe('wss://jogo.example.org:8443/ws');
  });
});
