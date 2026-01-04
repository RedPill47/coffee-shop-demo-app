# Setting Up a New Supabase Project

This guide will help you create a new Supabase project and apply all your database migrations.

## Option 1: Using Supabase Dashboard (Recommended for beginners)

### Step 1: Create a New Project
1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Click **"New Project"**
3. Fill in:
   - **Name**: Your project name (e.g., "perk-point-pro-dev")
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to you
   - **Pricing Plan**: Free tier or paid
4. Click **"Create new project"**
5. Wait 2-3 minutes for the project to be created

### Step 2: Get Your Project Credentials
1. In your new project dashboard, go to **Settings** → **API**
2. Copy these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
   - **service_role key** (starts with `eyJ...`) - Keep this secret!

### Step 3: Link Your Local Project
1. Update `supabase/config.toml` with your new project ID:
   ```toml
   project_id = "your-new-project-id"
   ```
   (Find the project ID in the URL: `https://supabase.com/dashboard/project/your-project-id`)

2. Or use the Supabase CLI to link:
   ```bash
   npx supabase link --project-ref your-project-id
   ```

### Step 4: Apply Migrations
Run all migrations to set up your database:

```bash
# Using Supabase CLI (recommended)
npx supabase db push

# Or manually via SQL Editor in dashboard:
# Copy and paste each migration file in order from supabase/migrations/
```

### Step 5: Update Environment Variables
Update your `.env` file (or create one):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

**Note**: The code uses `VITE_SUPABASE_PUBLISHABLE_KEY` (not `VITE_SUPABASE_ANON_KEY`).

## Option 2: Using Supabase CLI (Recommended for developers)

### Step 1: Install Supabase CLI (if not installed)
```bash
npm install -g supabase
# Or
npx supabase --version
```

### Step 2: Login to Supabase
```bash
npx supabase login
```
This will open your browser to authenticate.

### Step 3: Create a New Project
```bash
npx supabase projects create your-project-name --org-id your-org-id --db-password your-strong-password --region us-east-1
```

Or create it via dashboard and link it:
```bash
npx supabase link --project-ref your-project-id
```

### Step 4: Apply Migrations
```bash
# Push all migrations to the new project
npx supabase db push

# Or reset and apply all migrations (WARNING: deletes all data)
npx supabase db reset
```

### Step 5: Verify Migrations
Check that all migrations were applied:
```bash
npx supabase migration list
```

## Option 3: Export/Import from Existing Project

If you want to copy data from your existing project:

### Step 1: Export from Old Project
```bash
# Export schema only
npx supabase db dump -f schema.sql --project-id old-project-id

# Export data only (optional)
npx supabase db dump --data-only -f data.sql --project-id old-project-id
```

### Step 2: Import to New Project
```bash
# Apply schema
npx supabase db push --project-id new-project-id

# Import data (if exported)
# Use Supabase dashboard SQL Editor or psql
```

## Important Notes

1. **Migration Order**: Migrations are applied in chronological order based on their timestamps. Your migrations are already properly named.

2. **Initial Data**: After applying migrations, you may need to:
   - Create initial admin user manually
   - Set up initial settings row
   - Add any seed data

3. **Environment Variables**: Don't forget to update:
   - `.env` or `.env.local`
   - Any CI/CD environment variables
   - Frontend build environment variables

4. **RLS Policies**: All Row Level Security policies are included in your migrations, so they'll be applied automatically.

5. **Functions & Triggers**: All database functions and triggers are in your migrations.

## Verification Checklist

After setup, verify:
- [ ] All migrations applied successfully
- [ ] Can connect to database
- [ ] RLS policies are active
- [ ] Functions exist (check in Supabase dashboard → Database → Functions)
- [ ] Initial admin user can be created (if needed)
- [ ] Frontend can connect (check browser console)

## Troubleshooting

### Migration Errors
- Check migration order (timestamps)
- Verify enum values are added before use
- Check for syntax errors in SQL

### Connection Issues
- Verify environment variables are correct
- Check project is not paused (free tier pauses after inactivity)
- Verify API keys are correct

### RLS Policy Issues
- Check policies are created in migrations
- Verify user roles are set correctly
- Test with different user roles

## Quick Start Script

You can create a script to automate this:

```bash
#!/bin/bash
# setup-new-project.sh

echo "Setting up new Supabase project..."

# Link project (you'll need to provide project ID)
read -p "Enter your new project ID: " PROJECT_ID
npx supabase link --project-ref $PROJECT_ID

# Push migrations
echo "Applying migrations..."
npx supabase db push

echo "Setup complete! Don't forget to update your .env file."
```

Save as `setup-new-project.sh` and run: `bash setup-new-project.sh`

## Quick Reference: Environment Variables

Your project uses these environment variables (create `.env` file in project root):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-public-key-here
```

**Where to find these:**
- Supabase Dashboard → Settings → API
- `VITE_SUPABASE_URL` = Project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` = anon/public key (the one that starts with `eyJ...`)

**Important:** 
- Never commit `.env` to git (it should be in `.gitignore`)
- The `service_role` key is server-side only and should never be used in frontend code

## After Setup: Create First Admin User

After applying migrations, you'll need to create your first admin user:

1. **Sign up** a new user through your app's auth flow
2. **Get the user ID** from Supabase Dashboard → Authentication → Users
3. **Run this SQL** in Supabase SQL Editor:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   VALUES ('<YOUR_USER_UUID_HERE>', 'admin')
   ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
   ```

Or use an invite code:
1. Generate a manager/admin invite code in the Team page (after you're logged in as admin)
2. Use that code during signup

## Common Commands

```bash
# Link to a project
npx supabase link --project-ref your-project-id

# Push all migrations
npx supabase db push

# Check migration status
npx supabase migration list

# Reset database (WARNING: deletes all data)
npx supabase db reset

# Generate TypeScript types from database
npx supabase gen types typescript --project-id your-project-id > src/integrations/supabase/types.ts
```

