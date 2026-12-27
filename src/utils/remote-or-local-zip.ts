import { unzip, ZipInfo } from "unzipit";

export interface CommonZipFile {
  /**
   * Convert a zip entry to an URL that can be used to load the file, e.g. using `fetch`.
   *
   * Note that this function returns a Promise that resolves to an object URL,
   * which is not automatically invalidated/revoked.
   * If you can, try to invalidate the URL when you're done with it.
   *
   * @param filename the path to the file in the ZIP to convert to an object (formerly data) URL
   * @returns
   */
  getFileAsObjectURL(filename: string): Promise<string>;

  /**
   * Returns a list of all files in the ZIP file.
   *
   * @returns a promise to the list of file paths and names
   */
  getFileList(): Promise<string[]>;
}

export class LocalZipFile implements CommonZipFile {
  private constructor(private zipInfo: ZipInfo) {}

  public static async create(blob: Blob): Promise<LocalZipFile> {
    return new LocalZipFile(await unzip(blob));
  }

  async getFileList(): Promise<string[]> {
    return Object.keys(this.zipInfo.entries);
  }

  async getFileAsObjectURL(filename: string): Promise<string> {
    return URL.createObjectURL(await this.zipInfo.entries[filename].blob());
  }
}
