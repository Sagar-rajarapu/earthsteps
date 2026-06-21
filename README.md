# 🍃 EarthSteps — Carbon Awareness Platform

EarthSteps is a full-stack web application designed to help individuals measure, visualize, and reduce their daily carbon footprint. By logging activities across transportation, home energy, food, and waste management, users get immediate, science-backed insights into their CO₂ emissions. Additionally, a built-in AI Sustainability Coach turns raw data into customized weekly challenges and habit-building recommendations.

---

## ✨ Features

### 📊 1. Personal Carbon Dashboard
*   **Emission Aggregates**: Track your calculated carbon footprint (in kg CO₂e) for **Today**, **This Week**, and **This Month**.
*   **Dynamic Carbon Score**: Receive a rating from `0` to `100` that evaluates your emissions relative to a standard global sustainability benchmark (16 kg/day).
*   **Weekly Goal Progress**: Compare your real-time weekly emissions against a target threshold of **70 kg CO₂e**.
*   **Interactive Analytics**: View a **14-day emission trend** (Area Chart) and a **category breakdown** (Pie Chart) to identify exactly where your emissions come from.

### 🧮 2. Smart Carbon Calculator
*   Log logs across four primary categories:
    *   **Transport**: Travel distances in `km` for petrol, diesel, or electric cars, buses, trains, motorbikes, and short/long-haul flights.
    *   **Energy**: Power consumption in `kWh` for grid electricity, renewable mixes, and natural gas heating.
    *   **Food**: Meals logged by weight in `kg` (beef, lamb, pork, chicken, fish, dairy) or by count (vegetarian and vegan options).
    *   **Waste**: General landfill, recycled materials, or composted organics in `kg`.
*   **Live Preview Math**: Instantly calculates estimated emissions on-the-fly as you type, using peer-reviewed factors (from EPA, DEFRA, and IPCC).
*   **Log Management**: View recent entries and delete inaccurate logs easily.

### 🤖 3. AI Sustainability Coach
*   Powered by Google's **Gemini 2.5 Flash** (via direct OpenAI/Google API integration).
*   Analyzes the last 30 days of user logs and provides:
    1.  An empathetic, text-based **habit summary**.
    2.  **4 personalized recommendations** with specific weekly CO₂ savings (in kg).
    3.  A unique **Weekly Eco-Challenge** to encourage habit changes.

### 🔑 4. Secure Authentication & Demo Mode
*   Credential-based sign-in and registration (email & password) protected by Supabase Auth.
*   **Explore in Demo Mode**: Instant one-click preview logging in as a pre-configured demo user to test all features immediately.

---

## 🛠️ Technology Stack

| Component | Technology |
| :--- | :--- |
| **Framework** | [React 19](https://react.dev) + [TanStack Start](https://tanstack.com/router/latest/docs/start/overview) (Nitro server engine) |
| **Routing** | [TanStack Router](https://tanstack.com/router/latest/docs/framework/react/overview) |
| **Data Fetching** | [TanStack React Query v5](https://tanstack.com/query/latest) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) + [LightningCSS](https://lightningcss.dev) |
| **Icons** | [Lucide React](https://lucide.dev) |
| **Charts** | [Recharts](https://recharts.org) |
| **Database & Auth** | [Supabase](https://supabase.com) (PostgreSQL) |

---

## 🗄️ Database Schema & Security
EarthSteps uses PostgreSQL with **Row Level Security (RLS)** active on all tables. Users can only read, write, or delete their own data.

### Entity-Relationship Diagram

```mermaid
erDiagram
    users {
        uuid id PK
        string email
    }
    profiles {
        uuid id PK "references users.id"
        string display_name
        string avatar_url
        timestamptz created_at
        timestamptz updated_at
    }
    user_roles {
        uuid id PK
        uuid user_id FK "references users.id"
        app_role role "'admin' | 'user'"
    }
    activities {
        uuid id PK
        uuid user_id FK "references users.id"
        string category "'transportation' | 'electricity' | 'food' | 'waste'"
        string subtype
        numeric value
        string unit
        numeric co2_emission
        text notes
        timestamptz occurred_at
        timestamptz created_at
    }
    goals {
        uuid id PK
        uuid user_id FK "references users.id"
        numeric target_reduction_kg
        string period "'weekly' | 'monthly' | 'yearly'"
        timestamptz starts_at
        timestamptz ends_at
    }
    achievements {
        uuid id PK
        uuid user_id FK "references users.id"
        string badge_key
        string badge_name
        timestamptz earned_at
    }
    
    users ||--|| profiles : "has profile"
    users ||--o{ user_roles : "assigned role"
    users ||--o{ activities : "logs"
    users ||--o{ goals : "defines"
    users ||--o{ achievements : "earns"
```

### Table Definitions
*   `profiles`: User profiles linked to Supabase Auth (`display_name`, `avatar_url`).
*   `user_roles`: Manages user permissions (`'user'` or `'admin'` roles).
*   `activities`: Stores carbon logging entries (`category`, `subtype`, `value`, `unit`, `co2_emission`, `occurred_at`).
*   `goals`: User-defined goals (`target_reduction_kg`, `period`, `starts_at`, `ends_at`).
*   `achievements`: Badges unlocked by completing goals and tasks (`badge_key`, `badge_name`).

---

## 🚀 Getting Started

### Prerequisites
Ensure you have **Node.js** (v18+) and a package manager (**npm** or **bun**) installed.

### Setup Instructions

1.  **Clone and install dependencies**:
    ```bash
    npm install
    ```

2.  **Configure Environment Variables**:
    Create a `.env` file in the root directory:
    ```env
    # Supabase Connection
    SUPABASE_URL=https://your-project-id.supabase.co
    SUPABASE_PUBLISHABLE_KEY=your-anon-public-key-here
    SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

    # AI Coach API Key (Provide at least one)
    GEMINI_API_KEY=your-google-gemini-api-key-here
    # OR
    OPENAI_API_KEY=your-openai-api-key-here
    ```

3.  **Run Migrations**:
    Apply the SQL migrations located in `supabase/migrations/` to your Supabase PostgreSQL instance.

4.  **Start the Local Dev Server**:
    ```bash
    npm run dev
    ```
    Open `http://localhost:8080` in your browser.

---

## ⚙️ Recommended Supabase Configurations

### 1. Enable Demo Mode
To allow one-click login via **Demo Mode**:
1. Go to your **Supabase Dashboard** -> **Authentication** -> **Users**.
2. Click **Add User** -> **Create User**.
3. Create a user with:
   * **Email**: `demo@EarthSteps.com`
   * **Password**: `password123`
4. Toggle **on** **Auto-confirm user** (this prevents sending verification emails and marks the user as verified instantly).
5. Save.

### 2. Disable Email Confirmations (For Sandbox Testing)
To prevent hitting Supabase's free tier rate limit (**3 verification emails per hour**):
1. Go to **Authentication** -> **Providers** -> **Email**.
2. Toggle **off** the setting **Confirm email**.
3. Click **Save**.

This permits instant creation of any credentials account during local tests without email triggers.

---

## ☁️ Netlify Deployment (Drag-and-Drop)

Since EarthSteps is compiled as a static client-side Single Page Application (SPA), deploying it is extremely simple:

1.  **Build the Project**:
    Run the build script locally:
    ```bash
    npm run build
    ```
    This generates a standard `dist` folder at the root of your project containing `index.html`, assets, and `_redirects` configuration.
2.  **Deploy via Drag-and-Drop**:
    *   Go to [Netlify Drop](https://app.netlify.com/drop).
    *   Drag and drop the compiled **`dist`** folder directly into the browser upload zone.
3.  **Environment Variables**:
    *   Go to your Site Settings in Netlify -> **Environment variables**.
    *   Add your Supabase client and Gemini/OpenAI credentials using the prefix `VITE_` (so Vite can bundle them to the client):
        *   `VITE_SUPABASE_URL`
        *   `VITE_SUPABASE_PUBLISHABLE_KEY`
        *   `VITE_GEMINI_API_KEY` (or `VITE_OPENAI_API_KEY`)
4.  **Routing Handling**:
    We have pre-configured a `_redirects` file inside the `public/` directory (`/* /index.html 200`). This ensures that refreshing the page on sub-routes (like `/dashboard` or `/coach`) resolves correctly instead of showing a Netlify 404 error.

