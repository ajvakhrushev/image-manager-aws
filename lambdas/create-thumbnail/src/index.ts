import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import type { Handler } from "aws-lambda";
import sharp from "sharp";
import type { CreateThumbnailEvent, CreateThumbnailResult } from "./model";
import { streamToBuffer } from "./model";

const s3 = new S3Client({});
const THUMBNAIL_WIDTH = Number(process.env.THUMBNAIL_WIDTH ?? 300);
const THUMBNAIL_QUALITY = Number(process.env.THUMBNAIL_QUALITY ?? 80);
const OUTPUT_CONTENT_TYPE = "image/jpeg";

export const handler: Handler<CreateThumbnailEvent, CreateThumbnailResult> = async (event) => {
  console.log("Incoming event:", JSON.stringify(event, null, 2));

  const { bucket, key } = event;

  if (!bucket || !key) {
    throw new Error("Missing required input: bucket/key");
  }

  if (!key.startsWith("images/")) {
    throw new Error(`Invalid key. Expected images/*. Got: ${key}`);
  }

  const getRes = await s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );

  if (!getRes.Body) {
    throw new Error("S3 GetObject returned empty body");
  }

  const originalBuffer = await streamToBuffer(getRes.Body);
  const meta = await sharp(originalBuffer).metadata();
  const originalWidth = meta.width ?? 0;
  const originalHeight = meta.height ?? 0;
  const originalContentType = getRes.ContentType ?? "application/octet-stream";
  const originalSizeBytes = Number(getRes.ContentLength ?? originalBuffer.length);

  if (!originalWidth || !originalHeight) {
    throw new Error("Cannot detect original image dimensions");
  }

  const thumbBuffer = await sharp(originalBuffer)
    .resize({ width: THUMBNAIL_WIDTH })
    .jpeg({ quality: THUMBNAIL_QUALITY })
    .toBuffer();
  const thumbMeta = await sharp(thumbBuffer).metadata();
  const thumbnailWidth = thumbMeta.width ?? THUMBNAIL_WIDTH;
  const thumbnailHeight = thumbMeta.height ?? 0;
  const thumbnailSizeBytes = thumbBuffer.length;

  if (!thumbnailWidth || !thumbnailHeight) {
    throw new Error("Cannot detect thumbnail image dimensions");
  }

  const fileName = key.split("/").pop();

  if (!fileName) {
    throw new Error("Cannot parse file name from key");
  }

  const thumbnailKey = `thumbnails/${fileName.replace(/\.(png|jpg|jpeg|webp)$/i, "")}.jpg`;

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: thumbnailKey,
      Body: thumbBuffer,
      ContentType: OUTPUT_CONTENT_TYPE,
    })
  );

  const result: CreateThumbnailResult = {
    bucket,
    originalKey: key,
    originalWidth,
    originalHeight,
    originalSizeBytes,
    originalContentType,
    thumbnailKey,
    thumbnailWidth,
    thumbnailHeight,
    thumbnailSizeBytes,
    thumbnailContentType: OUTPUT_CONTENT_TYPE,
    thumbnailQuality: THUMBNAIL_QUALITY,
    status: "THUMBNAIL_CREATED",
  };

  console.log("Result:", JSON.stringify(result, null, 2));

  return result;
};
