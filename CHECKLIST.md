# ✅ DEPLOYMENT CHECKLIST

Follow these steps in order:

## Before You Start
- [ ] Download all files from this folder
- [ ] Have your VocalBridge API key ready: `vb_qxCVbc81oZNeKHu5-l_uPipCY80dWcL9vMzEZcNvV5c`

## Deployment Steps

### 1. Go to Vercel
- [ ] Visit https://vercel.com/
- [ ] Sign in (use GitHub for easiest setup)

### 2. Upload Project
- [ ] Click "Add New..." → "Project"
- [ ] Either:
  - Upload from GitHub (recommended)
  - OR drag & drop the folder directly

### 3. Deploy
- [ ] Vercel auto-detects Vite configuration
- [ ] Click "Deploy"
- [ ] Wait 1-2 minutes for first deployment

### 4. Add API Key (CRITICAL!)
- [ ] Go to your project dashboard
- [ ] Click "Settings" tab
- [ ] Click "Environment Variables"
- [ ] Add new variable:
  ```
  Name: VOCALBRIDGE_API_KEY
  Value: vb_qxCVbc81oZNeKHu5-l_uPipCY80dWcL9vMzEZcNvV5c
  Environments: Production, Preview, Development (select all)
  ```
- [ ] Click "Save"

### 5. Redeploy with API Key
- [ ] Go to "Deployments" tab
- [ ] Click "..." on latest deployment
- [ ] Click "Redeploy"
- [ ] Wait 30-60 seconds

### 6. Test Your App
- [ ] Click "Visit" to open your live app
- [ ] Click "Dashboard" in navigation
- [ ] See Koala in the right sidebar
- [ ] Click the microphone button
- [ ] Allow microphone permissions
- [ ] Say: "Add buy groceries"
- [ ] Verify task appears in the list

## ✨ Success!

If the task appears, your deployment is complete! 🎉

## 🐛 Troubleshooting

**Voice not working?**
- Did you add the VOCALBRIDGE_API_KEY environment variable?
- Did you redeploy after adding it?
- Did you allow microphone permissions?

**Build failed?**
- Check you uploaded ALL files
- Make sure package.json is in root directory
- Check build logs in Vercel dashboard

**Other issues?**
- Open browser console (F12) for error messages
- Check DEPLOYMENT_GUIDE.md for detailed troubleshooting

---

**Your deployed URL will look like:**
`https://your-project-name.vercel.app`

Share it with friends and start your mindful living journey! 🌱
