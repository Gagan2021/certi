# Blog Management System

## Overview
Complete blog management system with Tiptap rich text editor for creating, editing, and deleting blog posts from the admin panel.

## Features Implemented

### 1. Admin Panel Integration
- **Location**: `/admin/blogs`
- Added "Blog Posts" menu item in admin sidebar under "Content Management"
- Icon: Newspaper (from lucide-react)

### 2. Blog List Page (`/admin/blogs`)
**Features:**
- View all published and draft blog posts
- Display blog title, description, category, and status
- Show last updated date
- Quick actions: View, Edit, Delete
- "Create New Blog Post" button
- Empty state with call-to-action

**Components:**
- Card-based layout for each blog
- Badge for category and status
- Responsive design

### 3. Create New Blog (`/admin/blogs/new`)
**Features:**
- Rich text editor powered by Tiptap
- Form fields:
  - Title (auto-generates slug)
  - Slug (URL-friendly, editable)
  - Description (optional)
  - Category (dropdown from database)
  - Banner Image URL (optional)
  - Content (Tiptap editor)
- Two save options:
  - Save as Draft
  - Publish
- Real-time slug generation from title
- Cancel button to go back

**Tiptap Editor Features:**
- **Text Formatting**: Bold, Italic, Strikethrough, Inline Code
- **Headings**: H1, H2, H3
- **Lists**: Bullet List, Ordered List
- **Blocks**: Blockquote, Code Block with syntax highlighting
- **Media**: Image insertion (URL-based)
- **Links**: Add/edit hyperlinks
- **History**: Undo/Redo
- **Toolbar**: Visual toolbar with active state indicators
- **Syntax Highlighting**: Code blocks with lowlight integration

### 4. Edit Blog (`/admin/blogs/[id]/edit`)
**Features:**
- Load existing blog data
- Same form as create page
- Update blog content
- Change status (draft ↔ published)
- Loading state while fetching data
- Save changes or publish

### 5. Delete Blog
**Features:**
- Delete button with confirmation dialog
- Alert dialog to prevent accidental deletion
- Shows blog title in confirmation
- Refreshes list after deletion
- Toast notification on success/error

### 6. API Routes

#### GET `/api/blogs`
- Fetch all blogs with filters
- Query params: categoryId, status, limit, offset, search
- Returns blogs with category data

#### POST `/api/blogs`
- Create new blog post
- Requires admin authentication
- Validates data with Zod schema
- Checks for duplicate slug
- Optional category

#### GET `/api/blogs/[id]`
- Fetch single blog by ID
- Includes category data

#### PUT `/api/blogs/[id]`
- Update existing blog
- Requires admin authentication
- Validates data with Zod schema
- Checks for duplicate slug (if changed)
- Partial updates supported

#### DELETE `/api/blogs/[id]`
- Delete blog by ID
- Requires admin authentication
- Returns success message

#### GET `/api/blogs/categories`
- Fetch all blog categories
- Ordered by name

## Technical Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Editor**: Tiptap (React)
- **UI Components**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form (implicit)
- **Notifications**: Sonner (toast)
- **Icons**: Lucide React

### Backend
- **Database**: PostgreSQL (via Prisma)
- **ORM**: Prisma
- **Authentication**: NextAuth.js
- **Validation**: Zod
- **API**: Next.js API Routes

### Tiptap Extensions
- `@tiptap/react` - React bindings
- `@tiptap/starter-kit` - Essential extensions
- `@tiptap/extension-image` - Image support
- `@tiptap/extension-link` - Link support
- `@tiptap/extension-code-block-lowlight` - Syntax highlighting
- `lowlight` - Syntax highlighting engine

## Database Schema

```prisma
model Blog {
  id          String   @id @default(cuid())
  title       String
  slug        String   @unique
  description String?  @db.Text
  content     String   @db.Text
  bannerImage String?
  categoryId  String?
  status      String   @default("published")
  
  certificationId String?
  topicId         String?
  conceptId       String?

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  category      BlogCategory?  @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  certification Certification? @relation(fields: [certificationId], references: [id], onDelete: SetNull)
  topic         Topic?         @relation(fields: [topicId], references: [id], onDelete: SetNull)
  concept       Concept?       @relation(fields: [conceptId], references: [id], onDelete: SetNull)

  @@index([categoryId])
  @@index([slug])
}
```

## File Structure

```
app/
├── admin/
│   └── blogs/
│       ├── page.tsx                    # Blog list
│       ├── new/
│       │   └── page.tsx                # Create new blog
│       └── [id]/
│           └── edit/
│               └── page.tsx            # Edit blog
├── api/
│   └── blogs/
│       ├── route.ts                    # GET, POST blogs
│       ├── [id]/
│       │   └── route.ts                # GET, PUT, DELETE blog
│       └── categories/
│           └── route.ts                # GET categories
└── layout.tsx                          # Added Sonner Toaster

components/
└── admin/
    ├── admin-sidebar.tsx               # Updated with blog menu
    ├── delete-blog-button.tsx          # Delete confirmation
    └── tiptap-editor.tsx               # Rich text editor
```

## Usage

### Creating a Blog Post
1. Navigate to `/admin/blogs`
2. Click "New Blog Post"
3. Fill in the form:
   - Enter title (slug auto-generates)
   - Add description (optional)
   - Select category
   - Add banner image URL (optional)
   - Write content using the rich text editor
4. Click "Save as Draft" or "Publish"

### Editing a Blog Post
1. Navigate to `/admin/blogs`
2. Click the Edit icon on any blog
3. Modify the content
4. Click "Save as Draft" or "Publish"

### Deleting a Blog Post
1. Navigate to `/admin/blogs`
2. Click the Delete icon (trash)
3. Confirm deletion in the dialog
4. Blog is permanently deleted

### Using the Tiptap Editor

**Toolbar Buttons:**
- **B** - Bold text
- **I** - Italic text
- **S** - Strikethrough
- **<>** - Inline code
- **H1, H2, H3** - Headings
- **• List** - Bullet list
- **1. List** - Ordered list
- **"** - Blockquote
- **{ }** - Code block
- **Image** - Insert image (prompts for URL)
- **Link** - Add hyperlink (prompts for URL)
- **↶ ↷** - Undo/Redo

**Keyboard Shortcuts:**
- `Ctrl/Cmd + B` - Bold
- `Ctrl/Cmd + I` - Italic
- `Ctrl/Cmd + Z` - Undo
- `Ctrl/Cmd + Shift + Z` - Redo

## Security

### Authentication
- All write operations (POST, PUT, DELETE) require admin authentication
- Uses NextAuth.js session validation
- Checks for ADMIN role in AdminUser table

### Authorization
- Only users with `role: "ADMIN"` can manage blogs
- Returns 401 for unauthenticated requests
- Returns 403 for non-admin users

### Validation
- Zod schema validation on all inputs
- Slug uniqueness check
- Category existence validation
- XSS protection via React's built-in escaping

## Installation

Packages were installed with:
```bash
npm install @tiptap/react @tiptap/starter-kit @tiptap/extension-image @tiptap/extension-link @tiptap/extension-code-block-lowlight --legacy-peer-deps
npm install sonner --legacy-peer-deps
```

## Notes

### Why Tiptap?
- **Modern**: Built on ProseMirror, actively maintained
- **Extensible**: Modular architecture with extensions
- **React-friendly**: First-class React support
- **Customizable**: Full control over UI and behavior
- **Lightweight**: Only include what you need
- **Better than Gutenberg**: Gutenberg is WordPress-specific and heavy

### Why Not WordPress Gutenberg?
- Gutenberg is tightly coupled with WordPress
- Heavy dependencies (TinyMCE, WordPress APIs)
- Not designed for standalone React apps
- Tiptap provides better developer experience
- More modern and maintainable

### Content Storage
- Blog content is stored as HTML in the database
- Tiptap generates clean, semantic HTML
- Compatible with existing markdown rendering on frontend
- Code blocks include proper syntax highlighting classes

### Future Enhancements
- [ ] Image upload to cloud storage (currently URL-based)
- [ ] Draft auto-save
- [ ] Version history
- [ ] SEO metadata fields
- [ ] Scheduled publishing
- [ ] Bulk operations
- [ ] Search and filters
- [ ] Categories management UI
- [ ] Rich media embeds (YouTube, Twitter, etc.)
- [ ] Collaborative editing

## Troubleshooting

### Dependency Conflicts
If you encounter peer dependency issues, use:
```bash
npm install --legacy-peer-deps
```

### Editor Not Loading
- Check browser console for errors
- Ensure all Tiptap packages are installed
- Verify lowlight is compatible version

### Toast Not Showing
- Ensure Sonner Toaster is added to root layout
- Check that `<SonnerToaster />` is rendered

### API Errors
- Verify admin authentication
- Check Prisma schema matches database
- Ensure environment variables are set

## Success! 🎉

The blog management system is now fully functional with:
✅ Complete CRUD operations
✅ Professional Tiptap rich text editor
✅ Admin authentication and authorization
✅ Beautiful UI with shadcn/ui components
✅ Toast notifications
✅ Responsive design
✅ Type-safe with TypeScript
✅ Validated with Zod schemas
