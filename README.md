# AVIRU INDUSTRY - Furniture Website

A professional blue-themed furniture & lumber website with owner admin control panel.

## Features

- **Modern Blue Theme** - Professional color scheme inspired by premium industry standards
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Product Management** - Owner can easily add, edit, delete, and manage product availability
- **Image Uploads** - Upload product photos directly through the admin panel
- **Category Filtering** - Organize products into categories (Living Room, Bedroom, Office, Lumber, Outdoor, etc.)
- **Search Functionality** - Customers can search products by name or category
- **Contact Form** - Built-in enquiry system for customer leads

---

## Prerequisites

You need **Node.js** installed on your computer. If you don't have it:

### Option 1: Install Node.js (Recommended)
1. Go to https://nodejs.org/
2. Download the **LTS** (Long Term Support) version for Windows
3. Run the installer and follow the prompts
4. Restart your computer after installation

### Option 2: Use Without Node.js (Static Version)
If you cannot install Node.js, the website frontend will still display. However, the admin product management features (add/edit/delete) will require a server to function properly.

---

## Installation Steps

### Step 1: Install Dependencies
Open Command Prompt (or Terminal) in this folder and run:

```bash
npm install
```

This will install:
- Express.js (Web server)
- Multer (Image upload handling)
- CORS (Cross-origin support)
- Body Parser (Request parsing)
- UUID (Unique product IDs)

### Step 2: Start the Server
Run the following command to start the website:

```bash
npm start
```

Or for development (auto-restart on file changes):

```bash
npm run dev
```

### Step 3: Access the Website
Once the server is running, open your browser and go to:

- **Website**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin.html

---

## Admin Panel Guide

### Login Credentials
- **Username**: `admin`
- **Password**: `admin123`

> **IMPORTANT**: Change the default password in `server.js` file for security!

### How to Add a Product
1. Log in to the admin panel
2. Click **"Add Product"** in the sidebar
3. Fill in the product details:
   - **Name**: Product name
   - **Category**: Select from dropdown (Living Room, Bedroom, Office, Lumber, Outdoor, Dining, Other)
   - **Price**: Enter price in INR (₹)
   - **Availability**: Choose Available or Out of Stock
   - **Description**: Detailed product description
   - **Image**: Click the upload area to add a product photo (JPG/PNG, max 5MB)
4. Click **"Save Product"**

### How to Edit a Product
1. In the Products table, click the **blue edit icon** (pencil) next to the product
2. Modify the details as needed
3. Click **"Update Product"**

### How to Delete a Product
1. In the Products table, click the **red delete icon** (trash) next to the product
2. Confirm the deletion in the popup
3. The product will be permanently removed

### How to Mark Product as Unavailable (Without Deleting)
1. Click the **edit icon** for the product
2. Change **Availability** to "Out of Stock"
3. Click **"Update Product"**
4. The product will remain in the system but won't show on the website

---

## Customization Guide

### Change Company Name/Logo
Edit `public/index.html` and `public/admin.html`:
- Search for "AVIRU INDUSTRY" and replace with your company name

### Change Contact Information
Edit `public/index.html`, find the Contact section and update:
- Address
- Phone numbers
- Email addresses
- Working hours

### Change Admin Password
Open `server.js` and find this section:
```javascript
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';
```
Change to your desired credentials (restart server after changes).

### Change Theme Colors
Edit `public/css/style.css` and `public/css/admin.css`:
```css
:root {
  --primary: #1e3a8a;       /* Main blue */
  --primary-light: #3b82f6; /* Light blue */
  --primary-dark: #172554;  /* Dark blue */
  --accent: #f59e0b;        /* Orange accent */
}
```

### Add More Categories
Edit the category options in:
- `public/index.html` (category cards and filter buttons)
- `public/admin.html` (category dropdowns)
- `public/js/main.js` (filter logic)

---

## Project Structure

```
AD Project/
├── server.js                 # Main server file
├── package.json              # Dependencies
├── data/
│   └── products.json         # Product database (auto-generated)
├── uploads/                  # Product images storage
└── public/                   # Website files
    ├── index.html            # Main website
    ├── admin.html            # Admin control panel
    ├── css/
    │   ├── style.css         # Website styles (blue theme)
    │   └── admin.css         # Admin panel styles
    └── js/
        ├── main.js           # Website functionality
        └── admin.js          # Admin panel functionality
```

---

## Troubleshooting

### "npm is not recognized"
- Node.js is not installed. Install it from https://nodejs.org/
- Restart your computer after installation

### "Cannot find module"
- Run `npm install` again to install missing packages
</edit_file>

### "Port 3000 is already in use"
- Change the port in `server.js`: `const PORT = process.env.PORT || 3001;`
- Or stop the other application using port 3000

### Images not uploading
- Make sure the `uploads` folder exists
- Check that the server has write permissions
- Ensure images are under 5MB

### Products not showing on website
- Check the server is running (`npm start`)
- Open browser developer console (F12) for errors
- Check that products have `available` set to true

---

## Deployment Options

### For Local Network Access
1. Find your computer's IP address (run `ipconfig` in Command Prompt)
2. Access from other devices: `http://YOUR_IP:3000`

### For Internet Access ( Hosting )
Options include:
- **Render** (https://render.com) - Free tier available
- **Railway** (https://railway.app) - Free tier available
- **Heroku** (https://heroku.com) - Free tier available
- **VPS/Dedicated Server** - For full control

### Steps to Deploy
1. Upload all files to your hosting server
2. Run `npm install` on the server
3. Start the server with `npm start`
4. Configure your domain to point to the server

---

## Support

For any issues or customization help, contact your developer.

**Built for AVIRU INDUSTRY**

