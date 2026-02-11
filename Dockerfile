# Build stage
FROM node:20-alpine AS build

WORKDIR /app

# Install client dependencies and build
COPY client/package.json client/package-lock.json* ./client/
RUN cd client && npm install

COPY client/ ./client/
RUN cd client && npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Install server dependencies
COPY server/package.json server/package-lock.json* ./server/
RUN cd server && npm install --production

COPY server/ ./server/

# Copy built client
COPY --from=build /app/client/dist ./client/dist

# Create data directory for bookings JSON
RUN mkdir -p /data

ENV PORT=3001
ENV DATA_DIR=/data
ENV NODE_ENV=production

EXPOSE 3001

CMD ["node", "server/index.js"]
