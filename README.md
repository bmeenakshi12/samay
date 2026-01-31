# 🧘 SAMAY - Mindful Living

A beautiful, minimalist productivity app with an AI voice assistant (Koala) powered by VocalBridge.

![SAMAY Screenshot](https://via.placeholder.com/800x400/F5F2EB/2C2A26?text=SAMAY+Mindful+Living)

## ✨ Features

- **📝 Intention Management:** Track your daily goals and tasks
- **⏱️ Focus Timer:** 25-minute Pomodoro-style sessions
- **📔 Journal:** Reflect and capture your thoughts
- **🎤 Voice Assistant (Koala):** AI companion for task management and stress relief
- **🎨 Minimalist Design:** Clean, calming interface with earth tones

## 🗣️ Talk to Koala

Your AI voice assistant can:

- Add tasks: *"Add buy groceries"*
- Check tasks: *"What are my top tasks?"*
- Remove tasks: *"Remove the first task"*
- Provide support: *"I'm feeling stressed"*
- Add journal entries via voice

## 🚀 Quick Deploy to Vercel

1. Click the button below:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/samay-mindful-living)

2. Add environment variable:
   - `VOCALBRIDGE_API_KEY` = Your API key

3. Done! Your app is live! 🎉

## 📖 Full Deployment Guide

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed instructions.

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS
- **Build Tool:** Vite
- **Voice AI:** VocalBridge (LiveKit)
- **Deployment:** Vercel (Serverless)
- **Design:** Custom minimalist aesthetic

## 🎨 Design Philosophy

SAMAY embodies mindfulness through:

- **Serif Typography:** Elegant, traditional feel
- **Earth Tones:** Calming color palette (#F5F2EB, #2C2A26)
- **Minimal UI:** No distractions, just focus
- **Intentional Spacing:** Breathing room for clarity

## 🔐 Security

- API keys stored as environment variables
- Secure backend proxy (no keys in frontend)
- HTTPS encryption
- No data persistence (privacy-first)

## 📱 Local Development

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Add your VocalBridge API key to .env
VOCALBRIDGE_API_KEY=vb_your_key_here

# Start development server
npm run dev
```

Visit `http://localhost:5173`

## 📂 Project Structure

```
samay/
├── api/                    # Vercel serverless functions
│   └── voice-token.js      # Secure token endpoint
├── src/
│   ├── App.tsx             # Main application
│   ├── main.tsx            # Entry point
│   └── index.css           # Styles
├── package.json
├── vite.config.ts
└── DEPLOYMENT_GUIDE.md     # Detailed deploy instructions
```

## 🤝 Contributing

This is a personal mindfulness app, but feel free to fork and customize for your own use!

## 📄 License

MIT License - feel free to use this for your own mindful living journey!

## 🙏 Acknowledgments

- **VocalBridge** for the amazing voice AI platform
- **Vercel** for seamless deployment
- **LiveKit** for real-time voice communication

---

**Start your mindful living journey today! 🌱**

Made with ❤️ and mindfulness
