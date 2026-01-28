import type {
  APIGatewayProxyResult
} from "aws-lambda";

export type ImageMetadataItem = {
  imageId: string;
  bucket: string;
  originalKey: string;
  thumbnailKey?: string;
  createdAt?: string;
  status?: string;

  originalWidth?: number;
  originalHeight?: number;
  originalSizeBytes?: number;
  originalContentType?: string;

  thumbnailWidth?: number;
  thumbnailHeight?: number;
  thumbnailSizeBytes?: number;
  thumbnailContentType?: string;
  thumbnailQuality?: number;
};

export type ImageMetadataListItem = ImageMetadataItem & {
  originalUrl: string;
  thumbnailUrl?: string;
};

export type GetImagesListResponse = {
  items: ImageMetadataListItem[];
};

export type ErrorResponse = {
  message: string;
};

export function s3Url(bucket: string, key: string): string {
  return `https://${bucket}.s3.amazonaws.com/${key}`;
}

export function mapDdbItemToObject(item: Record<string, any>): ImageMetadataItem {
  return {
    imageId: item.imageId?.S,
    bucket: item.bucket?.S,
    originalKey: item.originalKey?.S,
    thumbnailKey: item.thumbnailKey?.S,

    originalWidth: item.originalWidth?.N ? Number(item.originalWidth.N) : undefined,
    originalHeight: item.originalHeight?.N ? Number(item.originalHeight.N) : undefined,
    originalSizeBytes: item.originalSizeBytes?.N ? Number(item.originalSizeBytes.N) : undefined,
    originalContentType: item.originalContentType?.S,

    thumbnailWidth: item.thumbnailWidth?.N ? Number(item.thumbnailWidth.N) : undefined,
    thumbnailHeight: item.thumbnailHeight?.N ? Number(item.thumbnailHeight.N) : undefined,
    thumbnailSizeBytes: item.thumbnailSizeBytes?.N ? Number(item.thumbnailSizeBytes.N) : undefined,
    thumbnailContentType: item.thumbnailContentType?.S,
    thumbnailQuality: item.thumbnailQuality?.N ? Number(item.thumbnailQuality.N) : undefined,

    createdAt: item.createdAt?.S,
    status: item.status?.S
  };
}

export function json<T>(statusCode: number, body: T): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "OPTIONS,GET"
    },
    body: JSON.stringify(body)
  };
}
