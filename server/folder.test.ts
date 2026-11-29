import { expect, test } from 'bun:test';
import { openFolder } from './folder';

function failure(path: string): Promise<unknown> {
  return openFolder({ path }).then(
    () => null,
    (error: unknown) => error,
  );
}

test('refuses relative paths', async () => {
  expect(String(await failure('some/folder'))).toContain('Not a folder');
});

test('refuses files, so it never opens a document or app', async () => {
  expect(String(await failure(import.meta.path))).toContain('Not a folder');
});
