import type { APIGatewayProxyResult } from 'aws-lambda';

export type ImageMetadataItem = {
  imageId: string;
  bucket: string;
  originalKey: string;
  thumbnailKey: string;
  status: string;
};

export type ErrorResponse = {
  message: string;
};

export const FORBIDDEN_STATUSES = new Set<string>(['PROCESSING']);

export function mapDdbItemToObject(item: Record<string, any>): ImageMetadataItem {
  return {
    imageId: item.imageId?.S,
    bucket: item.bucket?.S,
    originalKey: item.originalKey?.S,
    thumbnailKey: item.thumbnailKey?.S,
    status: item.status?.S,
  };
}

export function json<T>(statusCode: number, body: T): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'OPTIONS,DELETE',
    },
    body: JSON.stringify(body),
  };
}
