# 🏃 Territory Run

A real-time location-based web application where users “run” to capture territory, earn points, and compete on a live leaderboard.

---

## 🚀 Features

* 🔐 **Authentication System**

  * Signup & Login with secure backend validation

* 📍 **Real-time Location Tracking**

  * Tracks user movement and updates territory dynamically

* ⚔️ **Territory Capture System**

  * Users can claim and defend areas

* 🏆 **Leaderboard**

  * Displays top users based on area covered & points

* 🔄 **Real-time Updates**

  * Socket-based communication for live interactions

---

## 🛠️ Tech Stack

**Frontend**

* HTML, CSS, JavaScript
* Fetch API

**Backend**

* Node.js
* Express.js

**Database**

* PostgreSQL

**Other**

* Socket.io (real-time communication)

---

## 📁 Project Structure

```
project/
│
├── public/              # Frontend files
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── leaderboard.html
│   ├── style.css
│   └── script.js
│
├── server/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   ├── sockets/
│   └── index.js
│
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

```bash
# Clone repo
git clone https://github.com/Ravi-yadav06/territory-run.git

# Go to project folder
cd territory-run

# Install dependencies
npm install

# Start server
npm start
```

---

## 🔐 Environment Variables

Create a `.env` file in root:

```
PORT=5000
DB_URI=your_database_url
JWT_SECRET=your_secret_key
```

---

## 🎯 Future Improvements

* Add map visualization (Google Maps / Leaflet)
* Improve UI/UX
* Add achievements & badges
* Deploy project (Render / Vercel)

---

## 👨‍💻 Author

**Ravi Yadav**

---

## 💡 Key Learnings

* Built REST APIs using Express
* Implemented real-time features using sockets
* Designed dynamic frontend with API integration
* Managed authentication and user data securely

---

⭐ If you like this project, give it a star!
