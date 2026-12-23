#!/usr/bin/env bash

# Create folder to package the API production code
rm -rf .tmp-build/
mkdir .tmp-build/

# Copy monorepo root files
cp -v pnpm-lock.yaml package.json pnpm-workspace.yaml .tmp-build/
cp -vr .tooling .tmp-build/.tooling

# Copy reference-data package sources (buildpack will build it — skip node_modules and dist)
mkdir -p .tmp-build/packages/reference-data
cp -rv packages/reference-data/src packages/reference-data/scripts packages/reference-data/data packages/reference-data/package.json packages/reference-data/tsconfig.json packages/reference-data/tsdown.config.ts .tmp-build/packages/reference-data/

# Copy shared package sources (buildpack will build it — skip node_modules and dist)
mkdir -p .tmp-build/packages/shared
cp -rv packages/shared/src packages/shared/package.json packages/shared/tsconfig.json packages/shared/tsdown.config.ts .tmp-build/packages/shared/

# Copy api app sources (buildpack will build it)
mkdir -p .tmp-build/apps/api
cp -rv apps/api/src .tmp-build/apps/api/
cp -v apps/api/package.json apps/api/tsconfig.json apps/api/tsconfig.build.json apps/api/nest-cli.json apps/api/swc.config.json .tmp-build/apps/api/

# Copy data files needed for seed
cp -rv apps/api/data .tmp-build/apps/api/

# Copy scalingo specific files
cp -v apps/api/scalingo/.buildpacks apps/api/scalingo/Procfile apps/api/scalingo/cron.json .tmp-build/

# Make archive to upload the packaged built api
tar -czf api-scalingo.tar.gz .tmp-build
