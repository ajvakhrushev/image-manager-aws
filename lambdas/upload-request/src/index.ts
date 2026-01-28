import type {
  Handler,
  APIGatewayProxyEvent,
  APIGatewayProxyResult
} from "aws-lambda";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

import { ALLOWED_CONTENT_TYPES, json, safeJsonParse, UploadRequestBody } from "./model";

const BUCKET_NAME = process.env.BUCKET_NAME!;
const UPLOAD_PREFIX = process.env.UPLOAD_PREFIX!;
const TABLE_NAME = process.env.TABLE_NAME ?? 'ImagesMetadata';

const s3 = new S3Client({});
const ddb = new DynamoDBClient({});

export const handler: Handler<
  APIGatewayProxyEvent,
  APIGatewayProxyResult
> = async (event) => {
  try {
    const body = safeJsonParse<UploadRequestBody>(event.body);

    if (!body?.fileName || !body?.contentType) {
      return json(400, { message: "fileName and contentType are required" });
    }

    if (!ALLOWED_CONTENT_TYPES.has(body.contentType)) {
      return json(400, { message: `Unsupported contentType: ${body.contentType}` });
    }

    const imageId = randomUUID();
    const safeName = body.fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    const originalKey = `${UPLOAD_PREFIX}${imageId}_${safeName}`;
    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    const cmd = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: originalKey,
      ContentType: body.contentType
    });

    const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 60 });

    await ddb.send(
      new PutItemCommand({
        TableName: TABLE_NAME,
        Item: {
          imageId: { S: `${BUCKET_NAME}|${originalKey}` },
          status: { S: "PROCESSING" },
          bucket: { S: BUCKET_NAME },
          originalKey: { S: originalKey },
          originalContentType: { S: body.contentType },
          createdAt: { S: new Date().toISOString() },
          expiresAt: { N: expiresAt.toString() }
        },
        ConditionExpression: "attribute_not_exists(imageId)"
      })
    );

    return json(200, { originalKey, uploadUrl });
  } catch (err) {
    console.error(err);
    return json(500, { message: "Internal error" });
  }
};
