# Image Manager (AWS)

Serverless backend for image upload, listing, thumbnail generation, and deletion on **AWS**, built with **API Gateway + Lambda (Node.js 20) + S3 + DynamoDB**, plus a reusable **Sharp Lambda Layer**.

The project is organized as a set of independent Lambda functions, each with its own local build and deploy scripts, and a separate lifecycle for the Lambda layer.

---

## ✨ Features

* 📤 Upload images via presigned URLs
* 🖼 Automatic thumbnail generation (Sharp layer)
* 📄 Store and retrieve image metadata (DynamoDB)
* 📃 List images
* 🗑 Delete images (S3 + metadata)
* ⚡ Fast builds with `esbuild`
* ♻️ Reusable Lambda Layer for `sharp`

---

## 🧱 Architecture

* **API Gateway** — REST API
* **AWS Lambda (Node.js 20)** — backend logic
* **Amazon S3** — image & thumbnail storage
* **Amazon DynamoDB** — metadata storage
* **Lambda Layer (sharp)** — image processing

Each Lambda is isolated and deployed independently.

---

## 📁 Project Structure

```
image-manager-aws/
├─ lambdas/
│  ├─ upload-request/      # Presigned upload URL
│  ├─ create-thumbnail/    # Generate thumbnails (uses sharp layer)
│  ├─ get-images/          # List images
│  ├─ save-metadata/       # Save metadata to DynamoDB
│  └─ delete-image/        # Delete image + metadata
│
├─ layers/
│  └─ sharp/               # Lambda Layer (sharp)
│     ├─ nodejs/
│     │  ├─ package.json
│     │  └─ node_modules/
│     └─ sharp-layer.zip
│
├─ .gitignore
└─ README.md
```

---

## 🚀 Lambdas

Each lambda has its own `package.json` with scripts:

```json
{
  "scripts": {
    "build": "esbuild src/index.ts --bundle --platform=node --target=node20 --outfile=dist/index.js",
    "zip": "cd dist && zip -r ../function.zip index.js",
    "deploy": "npm run build && npm run zip && aws lambda update-function-code ..."
  }
}
```

### Deploy a single lambda

```bash
cd lambdas/upload-request
npm install
npm run deploy
```

---

## 🧩 Sharp Lambda Layer

`sharp` is packaged as a **separate Lambda Layer** and shared across functions.

### Structure

```
layers/sharp/
├─ nodejs/
│  ├─ package.json
│  └─ node_modules/
└─ sharp-layer.zip
```

### Install dependencies (Amazon Linux compatible)

```bash
docker run --rm -v "$PWD":/var/task \
  public.ecr.aws/lambda/nodejs:20 \
  bash -c "cd nodejs && npm install --production"
```

### Zip layer

```bash
zip -r sharp-layer.zip nodejs
```

### Publish layer

```bash
aws lambda publish-layer-version \
  --layer-name sharp \
  --zip-file fileb://sharp-layer.zip \
  --compatible-runtimes nodejs20.x \
  --region ca-central-1
```

### Attach layer to a lambda

```bash
aws lambda update-function-configuration \
  --function-name test-images-create-thumbnail \
  --layers arn:aws:lambda:REGION:ACCOUNT_ID:layer:sharp:VERSION \
  --region ca-central-1
```

---

## 🧪 Local Notes

* `node_modules` are **never committed**
* Lambda zip contains **only compiled JS**
* Layer zip contains **only `nodejs/node_modules`**

---

## 🔐 Requirements

* Node.js 20+
* AWS CLI configured (`aws configure`)
* Docker (for building sharp layer)

---

## 📝 Git Ignore

```gitignore
node_modules/
dist/
function.zip
layers/**/node_modules/
layers/**/sharp-layer.zip
.env
.DS_Store
```

---

## 📌 Notes

* All AWS resources are region‑specific (`ca-central-1` by default)
* Lambda names must match deploy scripts
* Sharp layer must be rebuilt when Node.js runtime changes

---

## 🧠 Status

Project is actively structured and ready for:

* CI/CD
* Terraform / CDK
* Frontend integration

---

Happy hacking 🚀
