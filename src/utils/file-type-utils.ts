/**
 * Detect the type of a file, to be compared case-insensitively.
 *
 * We allow multiple paths to detect the file type:
 * this is useful for when we have both local and remote files,
 * as well as to compensate for data URLs, for example.
 *
 * @param src the URL of the file, possibly a data URL
 * @param fileName the name of the file, if known, takes precedence over the URL
 * @param providedType the extension ("glb") or MIME type ("model/gltf-binary"), if known,
 *  takes precedence over everything else
 * @returns the file extension, or the MIME subtype if it does not map to a known extension
 */
export function detectFileType(
  src: string,
  fileName?: string | null,
  providedType?: string | null,
): string {
  const type = (providedType ?? "").trim();
  let fileType: string | undefined;
  if (type) {
    fileType = type.includes("/") ? type.split("/")[1] : type;
  } else if (src.startsWith("data:") && !fileName) {
    fileType = src.split(";", 1)[0].split("/")[1];
  } else {
    fileType = (fileName || getFileName(src)).split(".").pop();
  }
  fileType = fileType ?? "";

  // extract the type from content-types such as "x-ply-text", as needed e.g. for EasyDB
  fileType = /^x-([a-z]+)-(bin|txt|text)$/.exec(fileType)?.[1] ?? fileType;

  // normalize some known subtypes to the expected extensions
  switch (fileType.toLowerCase()) {
    case "gltf-binary":
      return "glb";
    case "gltf+json":
      return "gltf";
    default:
      return fileType;
  }
}

/**
 * Get the last path segment of an URL, without query parameters and hash fragments
 *
 * @param url the URL to extract the file name from
 * @returns the file name, may be empty
 */
export function getFileName(url: string): string {
  const cleanUrl = url.split(/[?#]/, 1)[0];
  return cleanUrl.slice(cleanUrl.lastIndexOf("/") + 1);
}
