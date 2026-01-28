import type {
  Handler,
  APIGatewayProxyEvent,
  APIGatewayProxyResult
} from "aws-lambda";
import {
  DynamoDBClient,
  GetItemCommand,
  DeleteItemCommand
} from "@aws-sdk/client-dynamodb";
import {
  S3Client,
  DeleteObjectCommand
} from "@aws-sdk/client-s3";

import {
  ErrorResponse,
  FORBIDDEN_STATUSES,
  json,
  mapDdbItemToObject,
} from './model';

const TABLE_NAME = process.env.DDB_TABLE_NAME || "ImagesMetadata";

const ddb = new DynamoDBClient({});
const s3 = new S3Client({});

export const handler: Handler<
  APIGatewayProxyEvent,
  APIGatewayProxyResult
> = async (event): Promise<APIGatewayProxyResult> => {
  try {
    const rawImageId = event.pathParameters?.imageId ?? '';
    const imageId = decodeURIComponent(rawImageId);

    if (!imageId) {
      return json<ErrorResponse>(400, { message: "Missing path parameter: imageId" });
    }

    const getResult = await ddb.send(
      new GetItemCommand({
        TableName: TABLE_NAME,
        Key: {
          imageId: { S: imageId }
        }
      })
    );

    if (!getResult.Item) {
      return json<ErrorResponse>(404, { message: "Image not found" });
    }

    const item = mapDdbItemToObject(getResult.Item);

    if (item.status && FORBIDDEN_STATUSES.has(item.status)) {
      return json<ErrorResponse>(409, {
        message: `Image with status ${item.status} cannot be deleted`
      });
    }

    await s3.send(
      new DeleteObjectCommand({
        Bucket: item.bucket,
        Key: item.originalKey
      })
    );

    await s3.send(
      new DeleteObjectCommand({
        Bucket: item.bucket,
        Key: item.thumbnailKey
      })
    );

    await ddb.send(
      new DeleteItemCommand({
        TableName: TABLE_NAME,
        Key: {
          imageId: { S: imageId }
        }
      })
    );

    return json(204, "");
  } catch (err) {
    console.error("DeleteImageById error:", err);
    return json<ErrorResponse>(500, { message: "Internal server error" });
  }
};
