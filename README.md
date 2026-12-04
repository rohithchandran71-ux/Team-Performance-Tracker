# Cricket Team Performance Tracker

A web application for managing, tracking, and comparing cricket team performance and individual player contributions in one centralized dashboard.

**Live Demo:** [chanteamdata.ai.studio](https://chanteamdata.ai.studio/)

## Features

- **Role-Based Access & Dashboards:** Tailored views and permissions for **Captains** (team management, match logging, full squad analytics) and **Players** (personal performance metrics, match history, and team standing).
- **Interactive Performance Analytics:** Visual comparison charts powered by Recharts to track batting averages, strike rates, bowling economy, and match-by-match team trends.
- **Real-Time Data Management:** Cloud-backed match and player statistics synced via Firebase.
- **Cross-Platform PDF Report Export:** Generate and download formatted team and player performance reports as PDFs—engineered to handle sandboxed `iframe` environments and Android browsers reliably via binary Blob generation.

## Tech Stack

- **Frontend:** React, Vite
- **Styling:** Tailwind CSS
- **Data Visualization:** Recharts
- **Backend & Database:** Firebase (Authentication & Firestore)

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm or yarn
- A Firebase project with Authentication and Firestore enabled

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/<your-repo-name>.git
   cd <your-repo-name>
