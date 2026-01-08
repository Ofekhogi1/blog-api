# Blog REST API

Advanced Web Applications Course - Assignment 2

## Team Members
- **Ofek** - Authentication & Posts
- **Shahar Arami (aramiy)** - Users, Comments & Documentation

## Overview
A RESTful API built with Node.js, Express, TypeScript, and MongoDB. Features include user authentication with JWT, full CRUD operations for users, posts, and comments, comprehensive testing with Jest, and API documentation with Swagger.

## Features
- 🔐 User authentication with JWT (access + refresh tokens)
- 👥 User management with CRUD operations
- 📝 Posts management with ownership validation
- 💬 Comments system with cascade deletion
- ✅ Input validation with express-validator
- 🛡️ Centralized error handling
- 📚 API documentation with Swagger
- 🧪 Comprehensive testing with Jest
- 📊 Test coverage tracking

## Technology Stack
- **Runtime**: Node.js 16+
- **Framework**: Express.js
- **Language**: TypeScript (strict mode)
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT with bcrypt
- **Validation**: express-validator
- **Testing**: Jest + supertest
- **Documentation**: Swagger UI

## Prerequisites
- Node.js 16 or higher
- MongoDB 4.4 or higher
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd "Assigment 2"
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/blog_api
JWT_ACCESS_SECRET=your_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
```

4. Ensure MongoDB is running:
```bash
mongosh
```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

### Running Tests
```bash
# Run all tests with coverage
npm test

# Run tests in watch mode
npm run test:watch

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration
```

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user (requires auth)

### Users (`/api/users`)
- `GET /api/users` - Get all users (requires auth, paginated)
- `GET /api/users/:id` - Get user by ID (requires auth)
- `PUT /api/users/:id` - Update user (requires auth)
- `DELETE /api/users/:id` - Delete user (requires auth)

### Posts (`/api/posts`)
- `POST /api/posts` - Create post (requires auth)
- `GET /api/posts` - Get all posts (public, paginated)
- `GET /api/posts/:id` - Get post by ID (public)
- `PUT /api/posts/:id` - Update post (requires auth, owner only)
- `DELETE /api/posts/:id` - Delete post (requires auth, owner only)

### Comments (`/api/comments`)
- `POST /api/comments` - Create comment (requires auth)
- `GET /api/comments/post/:postId` - Get comments by post (public, paginated)
- `GET /api/comments/:id` - Get comment by ID (public)
- `PUT /api/comments/:id` - Update comment (requires auth, owner only)
- `DELETE /api/comments/:id` - Delete comment (requires auth, owner only)

## API Documentation

After starting the server, access the Swagger documentation at:
```
http://localhost:3000/api-docs
```

## Project Structure

```
src/
├── config/              # Configuration files
│   ├── database.ts      # MongoDB connection
│   └── swagger.ts       # Swagger configuration
├── models/              # Mongoose models
│   ├── User.model.ts
│   ├── Post.model.ts
│   └── Comment.model.ts
├── controllers/         # Route controllers
│   ├── auth.controller.ts
│   ├── user.controller.ts
│   ├── post.controller.ts
│   └── comment.controller.ts
├── services/            # Business logic
│   ├── auth.service.ts
│   ├── user.service.ts
│   ├── post.service.ts
│   └── comment.service.ts
├── routes/              # Express routes
│   ├── auth.routes.ts
│   ├── user.routes.ts
│   ├── post.routes.ts
│   └── comment.routes.ts
├── middleware/          # Custom middleware
│   ├── auth.middleware.ts
│   ├── error.middleware.ts
│   └── validate.middleware.ts
├── validators/          # Request validation
│   ├── auth.validator.ts
│   ├── user.validator.ts
│   ├── post.validator.ts
│   └── comment.validator.ts
├── utils/               # Utility functions
│   ├── jwt.util.ts
│   ├── password.util.ts
│   └── error.util.ts
├── types/               # TypeScript types
│   └── express.d.ts
├── __tests__/           # Test files
│   ├── unit/
│   └── integration/
├── app.ts               # Express app
└── server.ts            # Entry point
```

## Testing Strategy

The project maintains high test coverage with:
- Unit tests for services, utilities, and middleware
- Integration tests for all API endpoints
- Coverage threshold of 70%+ across all modules

## Development Workflow

### Feature Branch Workflow
1. Pull latest changes: `git checkout develop && git pull origin develop`
2. Create feature branch: `git checkout -b feature/feature-name`
3. Make changes and commit: `git add . && git commit -m "feat: description"`
4. Push branch: `git push -u origin feature/feature-name`
5. Create Pull Request to `develop`
6. After review and approval, merge to `develop`

### Commit Message Format
```
<type>: <subject>

<body (optional)>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| NODE_ENV | Environment (development/production/test) | development |
| PORT | Server port | 3000 |
| MONGODB_URI | MongoDB connection string | mongodb://localhost:27017/blog_api |
| JWT_ACCESS_SECRET | Secret for access tokens | - |
| JWT_REFRESH_SECRET | Secret for refresh tokens | - |
| JWT_ACCESS_EXPIRATION | Access token expiration | 15m |
| JWT_REFRESH_EXPIRATION | Refresh token expiration | 7d |

## Common Issues & Solutions

### MongoDB Connection Error
- Ensure MongoDB is running: `mongosh`
- Check MONGODB_URI in `.env`
- For MongoDB Atlas, whitelist your IP address

### JWT Token Errors
- Verify JWT secrets are set in `.env`
- Check token format: `Bearer <token>`
- Ensure token hasn't expired

### Test Failures
- Use separate test database
- Clear database between tests
- Check async/await in tests

## License
ISC

## Contributors
- Ofek - Project setup, Authentication system, Posts CRUD
- Shahar Arami - Error handling, Users CRUD, Comments CRUD, Documentation

---

Built with ❤️ for Advanced Web Applications Course
