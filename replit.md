# SOC Power Analysis Application

## Overview

This is a scientific web application for statistical power analysis in soil organic carbon (SOC) monitoring studies. The application is built as a full-stack solution with a React/TypeScript frontend and Express/Node.js backend, providing tools for sample size calculation, power estimation, and interactive visualizations for SOC research.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack React Query for server state management
- **Routing**: wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts for statistical visualizations

### Backend Architecture
- **Runtime**: Node.js with Express framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints for statistical calculations
- **Validation**: Zod schemas for type-safe request/response validation
- **Development**: Hot module replacement with Vite integration

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM
- **Connection**: Neon Database serverless driver
- **Migrations**: Drizzle Kit for schema management
- **Session Storage**: PostgreSQL-based session management with connect-pg-simple

## Key Components

### Statistical Analysis Engine
The application implements scientific statistical functions based on de Gruijter et al. (2016) methodology:
- Sample size calculation using power analysis
- Statistical power estimation for given sample sizes
- Power curve generation for visualization
- Normal distribution approximations for statistical calculations

### Frontend Components
- **SampleSizeCalculator**: Input form and calculation interface for determining required sample sizes
- **PowerCalculator**: Interface for calculating statistical power given sample size parameters
- **PowerCurveChart**: Interactive visualization of power curves using Recharts
- **SummaryCard**: Analysis summary and recommendations display
- **ExportOptions**: Data export functionality for research documentation

### API Endpoints
- `POST /api/calculate-sample-size`: Calculate minimum required sample size
- `POST /api/calculate-power`: Calculate statistical power for given parameters
- `POST /api/power-curve`: Generate power curve data for visualization
- `GET /api/health`: Health check endpoint

## Data Flow

1. **User Input**: Scientists input SOC study parameters through React forms
2. **Validation**: Client-side validation using Zod schemas with server-side verification
3. **API Requests**: TanStack React Query manages API calls with automatic caching
4. **Statistical Processing**: Backend performs statistical calculations using proven methodologies
5. **Visualization**: Results are displayed through interactive charts and summary cards
6. **Export**: Users can export results in CSV format for further analysis

## External Dependencies

### Production Dependencies
- **@neondatabase/serverless**: PostgreSQL database connectivity
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **recharts**: Charting library for statistical visualizations
- **@radix-ui/***: Accessible UI component primitives
- **react-hook-form**: Form management with validation
- **zod**: Runtime type validation

### Development Dependencies
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **tailwindcss**: Utility-first CSS framework
- **@replit/vite-plugin-***: Replit-specific development tools

## Deployment Strategy

### Development Environment
- Vite development server with hot module replacement
- Express server with TypeScript compilation via tsx
- Database migrations managed through Drizzle Kit
- Environment variables for database configuration

### Production Build
- Frontend: Vite build process generating optimized static assets
- Backend: esbuild compilation to single JavaScript bundle
- Database: PostgreSQL with automated migrations
- Deployment: Node.js server serving both API and static frontend

### Environment Configuration
- `NODE_ENV`: Environment setting (development/production)
- `DATABASE_URL`: PostgreSQL connection string
- `REPL_ID`: Replit-specific environment identifier

## Changelog

- July 02, 2025. Initial setup
- July 02, 2025. Updated default SOC values: Baseline SOC = 40 Tn C, Target SOC = 43 Tn C

## User Preferences

Preferred communication style: Simple, everyday language.