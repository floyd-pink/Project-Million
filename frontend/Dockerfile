FROM node:22-bookworm-slim
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
EXPOSE 5137

CMD ["pnpm", "exec", "next", "dev", "--hostname", "0.0.0.0", "--port", "5137"]