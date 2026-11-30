export const STORAGE_PORT = Symbol('STORAGE_PORT');

export interface StoragePort {
  upload(buffer: Buffer, mimeType: string): Promise<string>;
}
