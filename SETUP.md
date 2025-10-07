# Setup Guide - Mock Interview System

This guide will help you set up the Mock Interview System locally for development.

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- OpenAI API key (for AI features)

## Quick Start

1. **Clone and Install Dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install all dependencies (backend + frontend)
   npm run install:all
   ```

2. **Environment Setup**

   **Backend (.env)**
   ```bash
   cd backend
   cp .env.example .env
   ```
   
   Edit `backend/.env` with your values:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/mock_interview_db"
   JWT_SECRET="your-super-secret-jwt-key"
   OPENAI_API_KEY="sk-your-openai-api-key"
   PORT=3001
   NODE_ENV="development"
   FRONTEND_URL="http://localhost:5173"
   ```

   **Frontend (.env)**
   ```bash
   cd frontend
   cp .env.example .env
   ```
   
   Edit `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:3001/api
   ```

3. **Database Setup**
   ```bash
   # Create PostgreSQL database
   createdb mock_interview_db
   
   # Run migrations and seed data
   npm run db:setup
   ```

4. **Start Development Servers**
   ```bash
   # Start both backend and frontend
   npm run dev
   ```
   
   This will start:
   - Backend API: http://localhost:3001
   - Frontend: http://localhost:5173

## Individual Commands

### Backend
```bash
cd backend

# Development
npm run dev

# Build
npm run build

# Production
npm start

# Database
npm run db:migrate
npm run db:generate
npm run db:seed
npm run db:studio

# Testing
npm test
npm run test:watch

# Linting
npm run lint
npm run lint:fix
```

### Frontend
```bash
cd frontend

# Development
npm run dev

# Build
npm run build

# Preview build
npm run preview

# Testing
npm test
npm run test:coverage

# Linting
npm run lint
npm run lint:fix
```

## Database Schema

The system uses Prisma ORM with PostgreSQL. Key entities:

- **Users**: Authentication and user management
- **UserProfiles**: Extended user information and preferences
- **Interviews**: Interview sessions
- **InterviewQuestions**: Questions within interviews
- **InterviewFeedback**: AI-generated feedback
- **QuestionBank**: Master question repository
- **UserProgress**: Performance tracking
- **Achievements**: Gamification features

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/upload-resume` - Upload resume
- `GET /api/users/progress` - Get progress data

### Interviews
- `POST /api/interviews` - Create interview
- `GET /api/interviews` - List interviews
- `GET /api/interviews/:id` - Get interview details
- `POST /api/interviews/:id/start` - Start interview
- `POST /api/interviews/:id/complete` - Complete interview

### Questions & Feedback
- `GET /api/questions` - Get question bank
- `POST /api/interviews/:id/questions/answer` - Answer question
- `GET /api/feedback/:id` - Get feedback details

## Features Implementation Status

### ✅ Completed
- Project architecture and folder structure
- Backend API with Express and Prisma
- User authentication system
- Resume upload and parsing
- Database schema and migrations
- Frontend with React and TypeScript
- Basic UI components and layout
- Authentication pages (login/register)
- Dashboard with mock data

### 🚧 In Progress
- AI interviewer integration
- Voice synthesis and recognition
- Feedback generation system

### 📋 Planned
- Interview room interface
- Real-time voice interaction
- Advanced analytics dashboard
- Achievement system
- PDF report generation
- Email notifications
- Progressive Web App features

## Development Guidelines

### Code Style
- Use TypeScript for type safety
- Follow ESLint and Prettier configurations
- Use conventional commit messages
- Write tests for new features

### File Structure
```
mock-interview-system/
├── backend/          # Express API server
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── utils/
│   ├── prisma/       # Database schema
│   └── uploads/      # File uploads
├── frontend/         # React application
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   └── utils/
│   └── public/
└── shared/          # Shared utilities
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure PostgreSQL is running
   - Check DATABASE_URL in .env
   - Verify database exists

2. **OpenAI API Errors**
   - Verify API key is correct
   - Check API quota and billing
   - Ensure network connectivity

3. **Port Conflicts**
   - Backend: Change PORT in .env
   - Frontend: Use --port flag with vite

4. **Build Errors**
   - Clear node_modules: `rm -rf node_modules && npm install`
   - Check TypeScript errors
   - Verify all dependencies are installed

### Getting Help

- Check the logs in terminal
- Review error messages carefully
- Ensure all environment variables are set
- Verify database migrations are up to date

## Next Steps

1. **Set up OpenAI API** for question generation
2. **Implement voice features** using Web Speech API
3. **Add real-time interview flow**
4. **Enhance UI/UX** with animations and better design
5. **Add comprehensive testing**
6. **Deploy to production** environment

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
