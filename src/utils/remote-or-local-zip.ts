import { RemoteZip } from "remote-zip";
import { unzip, ZipEntry, ZipInfo } from "unzipit";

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
  private zipInfo: ZipInfo | null = null;

  private constructor() {}
  async getFileList(): Promise<string[]> {
    if (this.zipInfo == null) {
      throw new Error("Zip file not initialized");
    }

    return Object.keys(this.zipInfo.entries);
  }

  public static async create(blob: Blob): Promise<LocalZipFile> {
    const zipFile = new LocalZipFile();
    zipFile.zipInfo = await unzip(blob);
    return zipFile;
  }

  async getFileAsObjectURL(filename: string): Promise<string> {
    if (this.zipInfo == null) {
      throw new Error("Zip file not initialized");
    }

    return URL.createObjectURL(await this.zipInfo.entries[filename].blob());
  }
}
