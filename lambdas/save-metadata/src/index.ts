import { DynamoDBClient, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import type { Handler } from 'aws-lambda';
import type { SaveMetadataEvent, SaveMetadataResult } from './model';

const ddb = new DynamoDBClient({});
const TABLE_NAME = process.env.TABLE_NAME ?? 'ImagesMetadata';

export const handler: Handler<SaveMetadataEvent, SaveMetadataResult> = async (
  event
) => {
  console.log('Incoming event:', JSON.stringify(event, null, 2));

  const {
    bucket,
    originalKey,
    originalWidth,
    originalHeight,
    originalSizeBytes,
    originalContentType,
    thumbnailKey,
    thumbnailWidth,
    thumbnailHeight,
    thumbnailSizeBytes,
    thumbnailContentType,
    thumbnailQuality,
  } = event;

  if (!bucket || !originalKey || !thumbnailKey) {
    throw new Error('Missing required input: bucket/originalKey/thumbnailKey');
  }

  const imageId = `${bucket}|${originalKey}`;
  const createdAt = new Date().toISOString();

  await ddb.send(
    new UpdateItemCommand({
      TableName: TABLE_NAME,
      Key: {
        imageId: { S: imageId }
      },

      UpdateExpression: `
        SET
          #status = :ready,

          originalWidth = :ow,
          originalHeight = :oh,
          originalSizeBytes = :os,
          originalContentType = :oct,

          thumbnailKey = :tk,
          thumbnailWidth = :tw,
          thumbnailHeight = :th,
          thumbnailSizeBytes = :ts,
          thumbnailContentType = :tct,
          thumbnailQuality = :tq
        REMOVE expiresAt
      `,

      ExpressionAttributeNames: {
        '#status': 'status'
      },

      ExpressionAttributeValues: {
        ':ready': { S: 'READY' },

        ':ow': { N: originalWidth.toString() },
        ':oh': { N: originalHeight.toString() },
        ':os': { N: originalSizeBytes.toString() },
        ':oct': { S: originalContentType },

        ':tk': { S: thumbnailKey },
        ':tw': { N: thumbnailWidth.toString() },
        ':th': { N: thumbnailHeight.toString() },
        ':ts': { N: thumbnailSizeBytes.toString() },
        ':tct': { S: thumbnailContentType },
        ':tq': { N: thumbnailQuality.toString() }
      },

      ConditionExpression: 'attribute_exists(imageId)'
    })
  );

  const result: SaveMetadataResult = {
    imageId,
    bucket,
    originalKey,
    thumbnailKey,
    createdAt,
    original: {
      width: originalWidth,
      height: originalHeight,
      sizeBytes: originalSizeBytes,
      contentType: originalContentType,
    },
    thumbnail: {
      width: thumbnailWidth,
      height: thumbnailHeight,
      sizeBytes: thumbnailSizeBytes,
      contentType: thumbnailContentType,
      quality: thumbnailQuality,
    },
    status: "SAVED",
  };

  console.log('Result:', JSON.stringify(result, null, 2));

  return result;
};
