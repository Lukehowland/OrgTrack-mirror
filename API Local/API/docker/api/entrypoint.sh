#!/bin/sh
set -e

echo "🚀 Starting OrgTrack API container initialization..."

# --- 1. Wait for SQL Server to be ready ---
echo "⏳ Waiting for SQL Server to be ready..."
until nc -z sqlserver 1433; do
    echo "   SQL Server is unavailable - sleeping"
    sleep 2
done
echo "✅ SQL Server is ready!"

# Additional safety pause for SQL Server stabilization
echo "⏳ Waiting 5 seconds for SQL Server stability..."
sleep 5

# --- 2. Wait for MongoDB to be ready ---
echo "⏳ Waiting for MongoDB to be ready..."
until nc -z mongodb 27017; do
    echo "   MongoDB is unavailable - sleeping"
    sleep 2
done
echo "✅ MongoDB is ready!"

# Additional safety pause for MongoDB stabilization
echo "⏳ Waiting 5 seconds for MongoDB stability..."
sleep 5

# --- 3. Verify node_modules exists ---
if [ ! -d "node_modules" ]; then
    echo "❌ ERROR: Node modules not found!"
    echo ""
    echo "📍 You are in DEVELOPMENT mode"
    echo ""
    echo "⚠️  IMPORTANT: Install dependencies:"
    echo "   1. Open terminal on your host machine"
    echo "   2. Navigate to project directory"
    echo "   3. Run: npm install"
    echo "   4. Restart Docker: docker-compose down && docker-compose up -d"
    echo ""
    exit 1
else
    echo "✅ Node modules found"
fi

# --- 4. Display environment information ---
echo "📋 Environment: ${NODE_ENV:-development}"
echo "🔌 API Port: ${PORT:-3000}"
echo "🗄️  SQL Server: ${MSSQL_HOST:-sqlserver}:${MSSQL_PORT:-1433}"
echo "🍃 MongoDB: ${MONGO_HOST:-mongodb}:${MONGO_PORT:-27017}"

echo "✅ OrgTrack API initialization complete!"
echo ""

# --- 5. Execute main container command ---
echo "🚀 Starting Node.js server..."
exec node server.js
