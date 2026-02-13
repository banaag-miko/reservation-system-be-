
## Project setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd reservation-system
   ```

2. **Start all services with Docker Compose**
   ```bash
   docker-compose up --build
   ```

   This will start:
   - PostgreSQL database (port 5432)
   - Redis cache (port 6379)
   - Backend API (port 3001)
   - Frontend application (port 3000)

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Swagger Docs: http://localhost:3001/api

### Local Development (Without Docker)

**Backend:**
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

**Technologies/Libraries:**
- NestJS
- Prisma ORM
- PostgreSQL database
- Redis (queue tracking)
- Swagger API documentation
- Redis


## PIN Validation System

### Core Algorithm

The PIN validation system implements a sophisticated queue-aware extension mechanism:

#### Basic Rules
1. **Activation Time**: PIN becomes valid 15 minutes before scheduled reservation
2. **Base Validity**: 30 minutes from activation time
3. **Queue Detection**: Monitors PIN submissions within a 5-minute rolling window

#### Queue Extension Logic

```
If queue detected (multiple PINs submitted within 5 minutes):
  Extension = Queue_Length × 3 minutes/person
  
Example:
  - Your reservation: 10:00 AM
  - PIN valid from: 9:45 AM
  - Base expiry: 10:15 AM
  - Queue detected: 3 people ahead
  - Extension: 3 × 3 = 9 minutes
  - New expiry: 10:24 AM
```

#### Implementation Details

**Redis Sorted Set**:
- Stores PIN confirmations with timestamps as scores
- Enables efficient time-range queries
- Auto-cleanup of old entries (>1 hour)

**Validation Flow**:
1. Check if PIN exists and not already confirmed
2. Verify current time is within activation window
3. Query Redis for recent confirmations (queue detection)
4. Calculate extended expiry time based on queue length
5. Validate against extended deadline


## Security Features

1. **PIN Hashing**: PINs are bcrypt-hashed before storage
2. **Input Validation**: Zod schemas on frontend, class-validator on backend
3. **CORS Protection**: Configured for specific frontend origin
4. **SQL Injection Prevention**: Prisma ORM with parameterized queries
5. **Type Safety**: Full TypeScript coverage

## Testing the System

1. **Create a reservation** with a future time (e.g., 10 minutes from now)
2. **Wait until 15 minutes before** the reservation time
3. **Try confirming** the PIN on the overview page
4. **Create multiple reservations** close together and confirm them in sequence to test queue extension
5. **Try confirming too early** to see validation messages

## Environment Variables

**Backend (.env)**:
```
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/reservation_db
REDIS_URL=redis://redis:6379
PORT=3001
FRONTEND_URL=http://localhost:3000