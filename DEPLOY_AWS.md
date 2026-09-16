# Deploy to AWS Amplify Hosting

This application uses Next.js 14 with middleware and server actions, so deploy it
as an Amplify Hosting **Web Compute** app connected to a Git repository. Amplify
does not support manual drag-and-drop deployment for server-rendered Next.js apps.

## 1. Test locally

```powershell
npm ci
npm run type-check
npm run build
```

## 2. Put this folder in its own Git repository

This directory currently sits inside an unrelated repository rooted at the
Windows user directory. Do not commit from that parent repository. Create a new,
empty GitHub repository for this app, then run these commands from this folder:

```powershell
git init
git add .
git commit -m "Prepare app for AWS Amplify"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

If `git remote add origin` reports that `origin` already exists, first confirm
that `git rev-parse --show-toplevel` prints this exact project directory. Do not
modify the unrelated parent repository just to fix that error.

## 3. Create the Amplify app

1. Open the AWS Amplify console and choose **Create new app**.
2. Choose **GitHub**, authorize AWS Amplify, and select the repository and the
   `main` branch.
3. Keep the application root empty because `package.json` is at repository root.
4. Amplify should detect `amplify.yml`. Confirm that the artifact directory is
   `.next` and the build command is `npm run build`.
5. Use the Standard build instance. Do not enable AWS WAF for a free/demo setup.

## 4. Add environment variables

In **Hosting > Environment variables**, add:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The Supabase anon/publishable key |

Both values are intentionally browser-visible. Never use the Supabase
`service_role` key here. If the variables are omitted, this codebase falls back
to its built-in demo login and mock data.

## 5. Deploy and verify

Choose **Save and deploy**. When the job finishes, open the generated
`*.amplifyapp.com` URL and test:

- login and logout;
- dashboard and stock pages;
- receiving and transfer actions;
- a hard refresh on a protected route;
- Supabase Auth URL settings, if Supabase is enabled.

For Supabase, add the Amplify URL to **Authentication > URL Configuration >
Redirect URLs**. If you later add a custom domain, add that URL too.

## Cost guardrails

- Amplify Hosting is usage-based; "free" means staying inside the applicable
  AWS Free Tier or promotional credits, not an unconditional forever-free plan.
- Create an AWS Budget alert (for example, USD 1 and USD 5 thresholds) before
  making the site public.
- Leave WAF disabled unless you intend to pay for it.
- Delete unused Amplify preview branches and old apps.
- Supabase has its own separate plan and limits.

## Security note

The current middleware treats the presence of the `auth-session` cookie as
authentication. This is suitable only for a private demo because the cookie is
not cryptographically verified by the middleware. Before using real business
data, replace that check with validated Supabase session handling and review the
database Row Level Security policies.
