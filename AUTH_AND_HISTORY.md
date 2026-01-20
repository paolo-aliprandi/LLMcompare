# Authentication & History Tracking

## Overview

LLM Compare now includes user authentication and persistent history tracking. This allows users to:
- Create accounts and securely sign in
- Track all LLM comparisons across sessions
- Search and filter comparison history
- View voting statistics and favorite models
- Export comparison data

## Architecture

### Authentication System

**File**: `src/lib/auth.ts`

The auth system uses a simple localStorage-based implementation for MVP (suitable for local development). In production, this should be replaced with a real backend API.

#### Features:
- **Sign Up** - Create new accounts with email, username, and password validation
- **Login** - Authenticate existing users
- **Session Management** - JWT-like tokens with 30-day expiration
- **Password Security** - Simple hashing (production should use bcrypt on backend)

#### API:
```typescript
// Sign up
await AuthService.signup({
  email: 'user@example.com',
  username: 'johndoe',
  password: 'securepassword123'
});

// Login
await AuthService.login({
  email: 'user@example.com',
  password: 'securepassword123'
});

// Get current session
const session = AuthService.getCurrentSession();

// Logout
await AuthService.logout();
```

### History Service

**File**: `src/lib/history.ts`

Stores and retrieves user comparison history with full-text search and filtering.

#### Features:
- **Save Comparisons** - Automatically save after each comparison
- **Retrieve History** - Get all comparisons with pagination
- **Filter** - By category, date range, or search query
- **Statistics** - Track voting patterns and favorite models
- **Delete** - Remove individual or all comparisons

#### API:
```typescript
// Save a comparison
await HistoryService.saveComparison(userId, {
  prompt: 'What is machine learning?',
  category: 'general',
  models: ['gpt-5', 'claude-3-5-sonnet-20241022'],
  answers: [...],
  votedAnswerId: 'answer-123',
  revealed: true,
});

// Get user's comparisons
const comparisons = await HistoryService.getComparisons(userId, {
  category: 'coding',
  limit: 20,
  offset: 0,
});

// Search
const results = await HistoryService.searchComparisons(userId, 'javascript');

// Get statistics
const stats = await HistoryService.getStats(userId);
// Returns:
// {
//   totalComparisons: 42,
//   comparisonsPerCategory: { general: 15, coding: 12, ... },
//   favoriteModels: [
//     { modelId: 'gpt-5', count: 28 },
//     { modelId: 'claude-3-5-sonnet-20241022', count: 23 }
//   ],
//   lastComparisonAt: Date
// }
```

### Auth Context

**File**: `src/lib/auth-context.tsx`

React context for global authentication state management.

#### Usage:
```typescript
import { useAuth } from '@/lib/auth-context';

function MyComponent() {
  const {
    user,           // Current user or null
    isAuthenticated, // Boolean
    isLoading,      // Auth operations in progress
    error,          // Last auth error
    login,          // Function: (email, password) => Promise<void>
    signup,         // Function: (email, username, password) => Promise<void>
    logout,         // Function: () => Promise<void>
    clearError,     // Function: () => void
  } = useAuth();

  return (
    <>
      {isAuthenticated && <p>Hello, {user?.username}!</p>}
    </>
  );
}
```

## Components

### LoginSignup Component

**File**: `src/components/LoginSignup.tsx`

Full-featured login/signup form with:
- Email validation
- Username availability check
- Password strength indicator
- Toggle between login and signup modes
- Error messages
- Loading states

```typescript
<LoginSignup onSuccess={() => setShowApp(true)} />
```

### UserHeader Component

**File**: `src/components/UserHeader.tsx`

Displays logged-in user info and provides quick access to:
- User avatar and name
- History button
- Settings button (placeholder)
- Logout button

```typescript
<UserHeader onViewHistory={() => setShowHistory(true)} />
```

### HistoryView Component

**File**: `src/components/HistoryView.tsx`

Modal overlay showing:
- List of all comparisons
- Filter by category
- Search by prompt or notes
- Pagination
- View/delete individual items
- Statistics

```typescript
{showHistory && (
  <HistoryView
    onClose={() => setShowHistory(false)}
    onSelectComparison={(comparison) => loadComparison(comparison)}
  />
)}
```

## Data Models

### User

```typescript
interface User {
  id: string;              // Unique user ID
  email: string;           // Unique email
  username: string;        // Unique username
  createdAt: Date;         // Account creation date
  updatedAt: Date;         // Last update date
}
```

### AuthSession

```typescript
interface AuthSession {
  user: User;
  token: string;           // JWT token
  expiresAt: Date;         // Token expiration (30 days)
}
```

### ComparisonHistory

```typescript
interface ComparisonHistory {
  id: string;              // Unique comparison ID
  userId: string;          // Owner's user ID
  prompt: string;          // Original prompt
  category: Category;      // Question category
  models: string[];        // Model IDs compared
  answers: Answer[];       // Full responses
  votedAnswerId: string | null;  // User's vote
  revealed: boolean;       // Whether models were revealed
  notes?: string;          // User's notes
  createdAt: Date;         // When comparison was created
  updatedAt: Date;         // Last edit time
}
```

## Integration with LLM Comparison

### Auto-saving Comparisons

When a user (authenticated) completes a comparison, it's automatically saved:

```typescript
// In Index.tsx handleSubmit callback:
if (isAuthenticated && user) {
  await HistoryService.saveComparison(user.id, {
    prompt,
    category,
    models: shuffledModels.map(m => m.id),
    answers: newAnswers,
    votedAnswerId: null,
    revealed: false,
  });
}
```

### Accessing History

Users can:
1. Click "History" button in UserHeader
2. View all past comparisons
3. Filter by category
4. Search by prompt text
5. Click to view previous comparison details
6. Delete comparisons

## Storage Backend

### Current Implementation (MVP)

- **Location**: Browser `localStorage`
- **Data Storage Keys**:
  - `llm_compare_auth` - Current session
  - `llm_compare_users` - Registered users
  - `llm_compare_history` - Comparisons

### Production Migration

To move to a real backend:

1. **Replace AuthService** with API calls to backend auth endpoints
2. **Update HistoryService** to use HTTP requests
3. **Add database migrations** for users and comparisons tables
4. **Implement real JWT** validation on backend
5. **Add encryption** for sensitive data
6. **Set up HTTPS** for all API calls

Example backend migration:
```typescript
// Replace localStorage with API calls
static async signup(data: SignUpData): Promise<AuthSession> {
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  if (!response.ok) throw new Error('Signup failed');
  return response.json();
}
```

## Security Considerations

### Current (MVP)

⚠️ **NOT PRODUCTION READY**:
- Passwords hashed client-side (should be hashed on server)
- No HTTPS enforcement (required in production)
- Tokens stored in localStorage (vulnerable to XSS)
- No rate limiting (needed to prevent brute force)

### Before Production Deployment

✅ **Required Changes**:
1. Move authentication to secure backend
2. Use HTTPS only
3. Implement server-side session tokens
4. Add rate limiting on login/signup
5. Enable CSRF protection
6. Hash passwords with bcrypt (minimum)
7. Rotate tokens periodically
8. Implement refresh tokens
9. Add 2FA support
10. Log security events

## Testing

### Test Sign Up
1. Open app → LoginSignup shown
2. Enter email, username, password
3. Click "Create Account"
4. Should see user header with username

### Test Login
1. Sign out (click Logout in UserHeader)
2. Sign in with credentials
3. Should restore session and show user header

### Test History
1. Make a comparison while logged in
2. Click History button
3. Should see comparison in list
4. Can filter by category, search, or delete

### Test Persistence
1. Make comparisons
2. Refresh page
3. Should stay logged in
4. History should be preserved

## Future Enhancements

- [ ] Profile page with user preferences
- [ ] Export history as CSV/JSON
- [ ] Share comparisons with others
- [ ] Collaborative voting
- [ ] Model rating system
- [ ] Batch comparisons across multiple models
- [ ] Email notifications for new models
- [ ] Advanced analytics dashboard
- [ ] API access token management
- [ ] OAuth integration (Google, GitHub)
- [ ] Two-factor authentication
- [ ] Comparison versioning
- [ ] Public comparison galleries
