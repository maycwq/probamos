import { describe, expect, it } from 'vitest';
import { checkPublicUrl, joinUrl } from '../../src/shared/publicUrl.ts';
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

  it('gives the stage one join link from the public address, whatever page the stage was opened from', () => {
    const env = setup({ publicUrl: 'https://probamos.example.org', stageOrigin: 'http://localhost:3100' });
    const view = env.stage.view();
    expect(view.publicOrigin).toBe('https://probamos.example.org');
    expect(view.joinUrl).toBe(joinUrl('https://probamos.example.org', view.joinCode!));
    expect(view.joinUrl).toMatch(/^https:\/\/probamos\.example\.org\/play\?c=[A-Z0-9]{5}$/);
    expect(JSON.stringify(view)).not.toContain('localhost');
  });

  it('falls back to the stage page in development only when no public address is set', () => {
    const env = setup({ publicUrl: null, stageOrigin: 'http://localhost:5173' });
    expect(env.stage.view().joinUrl).toBe(`http://localhost:5173/play?c=${env.session.joinCode}`);
  });

  it('stops offering the link once the group is closed', () => {
    const env = setup({ publicUrl: 'https://probamos.example.org' });
    env.phone('Ana');
    env.phone('Bia');
    env.ops.send({ c: 'lock' });
    expect(env.stage.view().joinUrl).toBeUndefined();
  });
});
