# Build stage
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source files
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:20-slim

WORKDIR /app

# Copy built assets and server
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/server.ts ./

# Install production dependencies only
RUN npm install --omit=dev

# Install tsx to run the server.ts
RUN npm install -g tsx

EXPOSE 3000

# Start the application
CMD ["tsx", "server.ts"]
