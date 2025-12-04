FROM node:20-alpine

WORKDIR /app

# Install dependencies for healthchecks
RUN apk add --no-cache netcat-openbsd curl

# Copy package files
COPY package*.json ./

# Install npm dependencies
RUN npm install

# Copy application code
COPY . .

# Copy entrypoint script
COPY docker/api/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Expose port (internal - not exposed to host, only to nginx)
EXPOSE 3000

# Health check - verifica que Node.js esté respondiendo
HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=40s \
    CMD curl -f http://localhost:3000/api/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
