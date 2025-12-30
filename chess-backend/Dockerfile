FROM node:18-alpine

WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    stockfish \
    python3 \
    make \
    g++

# Copy package files
COPY package*.json ./
RUN npm install

# Copy source
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
