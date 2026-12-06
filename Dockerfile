FROM node:22-bookworm-slim

WORKDIR /app

# Native build tools for better-sqlite3 if prebuilt binary is unavailable
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install && npm --prefix server install && npm --prefix client install

COPY . .

RUN npm run build

ENV NODE_ENV=production
ENV PORT=10000
EXPOSE 10000

CMD ["npm", "start"]
