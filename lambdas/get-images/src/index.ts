import type {
  Handler,
  APIGatewayProxyEvent,
  APIGatewayProxyResult,
} from 'aws-lambda';

import { DynamoDBClient, ScanCommand } from '@aws-sdk/client-dynamodb';
import {
  ErrorResponse,
  GetImagesListResponse,
  json,
  ImageMetadataListItem,
  mapDdbItemToObject,
  s3Url,
} from './model';

const TABLE_NAME = process.env.TABLE_NAME || 'ImagesMetadata';
const ddb = new DynamoDBClient({});

export const handler: Handler<
  APIGatewayProxyEvent,
  APIGatewayProxyResult
> = async (): Promise<APIGatewayProxyResult> => {
  try {
    const result = await ddb.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        Limit: 100,
      })
    );

    const items = (result.Items ?? []).map(mapDdbItemToObject);

    items.sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    );

    const responseItems: ImageMetadataListItem[] = items.map((x) => ({
      ...x,
      originalUrl: s3Url(x.bucket, x.originalKey),
      thumbnailUrl: x.thumbnailKey
        ? s3Url(x.bucket, x.thumbnailKey)
        : undefined,
    }));

    return json<GetImagesListResponse>(200, { items: responseItems });
  } catch (err) {
    console.error('GetImagesList error:', err);
    return json<ErrorResponse>(500, { message: 'Internal error' });
  }
};
