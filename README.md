# Automated Interview Simulation and Feedback System

A comprehensive full-stack web application that provides AI-powered mock interviews with voice interaction, detailed feedback, and progress tracking.

## 🚀 Features

### Core Features
- **User Profile & Resume Upload**: Upload and parse resumes with NLP-based skill extraction
- **AI Interviewer**: Voice-based dynamic questioning system
- **Adaptive Interview Flow**: Questions adapt based on role, level, and previous answers
- **Comprehensive Feedback**: Detailed scoring and improvement suggestions
- **Progress Dashboard**: Track interview history and improvement over time

### Advanced Features
- **Multi-level Support**: Fresher to Senior level interviews
- **Role-specific Questions**: Tailored for different job roles
- **Voice Analysis**: Pronunciation, fluency, and confidence scoring
- **Real-time Adaptation**: Dynamic follow-up questions
- **Gamification**: Achievement badges and progress tracking

## 🏗️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │    │  Express API    │    │   PostgreSQL    │
│                 │    │                 │    │                 │
│ • Auth Pages    │◄──►│ • User Auth     │◄──►│ • User Profiles │
│ • Dashboard     │    │ • Resume Parse  │    │ • Interviews    │
│ • Interview UI  │    │ • AI Interviewer│    │ • Feedback      │
│ • Feedback View │    │ • Feedback Gen  │    │ • Questions     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   AI Services   │
                    │                 │
                    │ • OpenAI GPT    │
                    │ • Whisper STT   │
                    │ • TTS Engine    │
                    │ • NLP Parser    │
                    └─────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **shadcn/ui** for components
- **React Router** for navigation
- **Zustand** for state management
- **React Hook Form** for forms

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **Prisma** ORM with PostgreSQL
- **JWT** for authentication
- **Multer** for file uploads
- **Sharp** for image processing

### AI & NLP
- **OpenAI GPT-4** for question generation
- **Whisper** for speech-to-text
- **Web Speech API** for text-to-speech
- **spaCy** for resume parsing
- **Sentiment analysis** for feedback

### Database
- **PostgreSQL** for production
- **Prisma** for database management
- **Redis** for caching (optional)

### Deployment
- **Vercel** for frontend
- **Railway/Render** for backend
- **Supabase** for database (alternative)

## 📁 Project Structure

```
mock-interview-system/
├── frontend/                 # React application
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── hooks/          # Custom hooks
│   │   ├── stores/         # Zustand stores
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   ├── public/
│   └── package.json
├── backend/                  # Express API server
│   ├── src/
│   │   ├── controllers/    # Route controllers
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── config/         # Configuration
│   │   └── utils/          # Utility functions
│   ├── prisma/             # Database schema
│   └── package.json
├── shared/                   # Shared types and utilities
└── docs/                    # Documentation
```

## 🚦 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL
- OpenAI API key

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd mock-interview-system
```

2. Install dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

3. Set up environment variables
```bash
# Backend .env
DATABASE_URL="postgresql://..."
JWT_SECRET="your-jwt-secret"
OPENAI_API_KEY="your-openai-key"

# Frontend .env
VITE_API_URL="http://localhost:3001"
```

4. Set up database
```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

5. Start development servers
```bash
# Backend (Terminal 1)
cd backend
npm run dev

# Frontend (Terminal 2)
cd frontend
npm run dev
```

## 📊 Interview Flow

1. **Authentication**: User login/signup
2. **Profile Setup**: Resume upload and role selection
3. **Interview Configuration**: Select level and interview type
4. **AI Interview**: Voice-based dynamic questioning
5. **Feedback Generation**: Comprehensive analysis and scoring
6. **Dashboard**: View results and track progress

## 🤖 AI Components

### Question Generation
- Role-specific question banks
- Dynamic follow-up generation
- Difficulty adaptation based on performance

### Feedback Analysis
- Technical knowledge assessment
- Communication skills evaluation
- Confidence and fluency scoring
- Improvement recommendations

## 🔧 Development

### Available Scripts

**Backend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run test` - Run tests
- `npm run db:migrate` - Run database migrations

**Frontend:**
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run test` - Run tests

### Code Style
- ESLint + Prettier for code formatting
- Husky for pre-commit hooks
- TypeScript strict mode enabled

## 🚀 Deployment

The application is designed for easy deployment:
- **Frontend**: Vercel with automatic deployments
- **Backend**: Railway/Render with Docker support
- **Database**: PostgreSQL on Railway or Supabase

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please open an issue or contact the development team.
