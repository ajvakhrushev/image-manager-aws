export type SaveMetadataEvent = {
  bucket: string;
  originalKey: string;
  thumbnailKey: string;
  originalWidth: number;
  originalHeight: number;
  originalSizeBytes: number;
  originalContentType: string;
  thumbnailWidth: number;
  thumbnailHeight: number;
  thumbnailSizeBytes: number;
  thumbnailContentType: string;
  thumbnailQuality: number;
  status: "THUMBNAIL_CREATED";
};

export type SaveMetadataResult = {
  imageId: string;
  bucket: string;
  originalKey: string;
  thumbnailKey: string;
  createdAt: string;
  original: {
    width: number;
    height: number;
    sizeBytes: number;
    contentType: string;
  };
  thumbnail: {
    width: number;
    height: number;
    sizeBytes: number;
    contentType: string;
    quality: number;
  };
  status: "SAVED";
};
