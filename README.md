# CastConnect

CastConnect is a premium, high-aesthetic web platform designed to bridge the gap between movie production teams (directors, casting agents) and aspiring actors. It features automated profile trait-matching algorithms and serverless database storage.

---

## 🎬 Project Concept & Workflow

1. **User Roles**: 
   - **Actors**: Aspiring talent registering physical and professional profile details.
   - **Movie Teams**: Directors or production studios posting audition listings and reviewing candidates.
2. **Casting Registration**: Actors save their key attributes: Age, Height (cm), Skin Tone (Fair, Wheatish, Dusky, Dark), Languages Spoken, and Acting Experience.
3. **Audition Posting**: Movie teams specify strict casting requirements (Age ranges, Height ranges, Skin tone preference, Language fluency, and Minimum experience).
4. **Smart Matching Engine**: The platform dynamically computes a percentage match score (0–100%) between each actor profile and audition parameters, helping casting directors sort applicants by match suitability.

---

## ⚡ Tech Stack & Architecture

- **Frontend**: Pure HTML5 & Vanilla Javascript. Includes custom glassmorphic styling, glowing dark-theme variables, and interactive modal dashboards.
- **Backend**: Express.js server hosted on Vercel Serverless Functions (`api/index.js`).
- **Database**: Cloud-hosted **MongoDB Atlas** with a built-in automated **Cloud Key-Value Store** fallback to bypass IP whitelisting limits and prevent hangs.
- **Routing**: Vercel-native JSON redirects mapping all requests from `/api/*` to the serverless function.

---

## 📂 Project Structure

- `index.html`: Homepage layout, registration forms, dashboards, and founder showcase.
- `styles.css`: CSS Variables, styling panels, glow badges, custom scrollbars, and keyframe animations.
- `app.js`: Dynamic client logic and authentication handler.
- `api/index.js`: Node.js/Express.js backend endpoints connecting to MongoDB.
- `package.json`: Backend Node package dependencies.
- `vercel.json`: Vercel routing rules.
- `founder.jpg`: Portrait image of the founder, REVANTH.

---

## 🚀 How to Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the Express server locally:
   ```bash
   node api/index.js
   ```
3. Open `index.html` in your browser.

---

## 🛠️ Vercel Deployment

Deploy the website to production in seconds:
1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```
2. Deploy to production:
   ```bash
   vercel --prod
   ```

---

## 👤 Credits

* **Founder & Visionary**: REVANTH
