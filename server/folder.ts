import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import type { RpcInput } from '@getpaseo/plugin';
import { execCommand } from '@getpaseo/plugin/server';
import type { openFolderRpc } from '../shared/folder';

const openers: Partial<Record<NodeJS.Platform, string>> = { darwin: 'open', win32: 'explorer' };

export async function openFolder({ path }: RpcInput<typeof openFolderRpc>) {
  // Only real directories: the path reaches a shell-free exec, but should never open files or URLs.
  if (!isAbsolute(path) || !(await stat(path)).isDirectory()) {
    throw new Error(`Not a folder: ${path}`);
  }
  await execCommand(openers[process.platform] ?? 'xdg-open', [path]);
  return { opened: true };
}
