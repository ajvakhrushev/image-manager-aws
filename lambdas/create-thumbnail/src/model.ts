export type CreateThumbnailEvent = {
  bucket: string;
  key: string;
};

export type CreateThumbnailResult = {
  bucket: string;
  originalKey: string;
  originalWidth: number;
  originalHeight: number;
  originalSizeBytes: number;
  originalContentType: string;
  thumbnailKey: string;
  thumbnailWidth: number;
  thumbnailHeight: number;
  thumbnailSizeBytes: number;
  thumbnailContentType: string;
  thumbnailQuality: number;
  status: "THUMBNAIL_CREATED";
};

export function streamToBuffer(stream: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}
