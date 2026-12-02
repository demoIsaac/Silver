# Silver Health Awareness Initiative — Staff Admin User Guide

Welcome! This short guide explains how staff members can run the admin dashboard and replace pictures or update content across every section of the website.

## 1. How to Open & Sign In to the Admin Dashboard

1. Open your website in any browser and add **`/admin`** to the end of the web address (for example, `https://www.silverhealthawareness.com/admin` or `<your-app-url>/admin`).
   *(The admin link is hidden from public menus to keep the website clean and secure.)*
2. **First-time setup**: On your very first visit (before `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment secrets are set), enter your chosen **Username** and **Password** (at least 8 characters) and click **Save Admin Credentials & Sign In**. This locks setup and signs you straight into the dashboard.
3. **Every visit after setup**: Enter your **Username** and **Password** and click **Sign In to Dashboard**. *(For production deployments, set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in your server's Secrets/Environment Variables, which always take priority. Google Admin Sign-In also remains available as an optional sign-in method.)*
4. On your first login, if you see the **"Initialize Database Content"** banner on the Overview page, click it once so the starter blog posts, gallery photos, and settings are saved and ready for editing.

---

## 2. How to Replace Pictures in Every Section of the Website

Every picture across the website can be replaced directly from `/admin` (JPG, PNG, or WebP up to 5MB each—compressed automatically for fast mobile loading):

- **Official Website Logo, Homepage Hero Banner, About Us ("Who We Are") Photo & Team Member Portraits**:
  1. Go to **Settings** in the admin sidebar.
  2. In the **Website Pictures & Branding** section at the top, click **Upload New** (or **Upload** under a Team Member) to choose a photo from your phone or computer.
  3. The new picture uploads and updates the live website automatically. Click **Reset** or **Clear** anytime to revert to the default.
- **Homepage Featured Gallery & Gallery Page Photos**:
  1. Go to **Gallery** in the admin sidebar.
  2. Drag and drop new photos (or click **Choose Photos from Device**) to upload one or multiple photos at once, then add captions, category, location, date, and tick **Feature on Homepage Gallery Preview**.
  3. To replace an existing photo without losing its caption or order, click **Edit** on that photo, click **Upload Replacement Photo**, and then click **Save Changes**.
- **Blog Post Featured Images & Inline Article Pictures**:
  1. Go to **Blog Posts** → click **Edit** on an article (or **Create New Post**).
  2. Click **Upload** next to **Featured Image** to replace the article's cover photo.
  3. Inside the **Article Body** toolbar, click the **Image** icon to upload and insert pictures anywhere inside the article.

---

## 3. How to Add or Edit a Blog Post

1. Click **Blog Posts** → **Create New Post** (or **Edit** an existing post).
2. Enter the **Title**, **Category**, **Author**, **Featured Image**, **Excerpt**, and write the **Article Body** using the toolbar for Headings, Bold, Lists, Quotes, Links, Images, and YouTube Videos.
3. Click **Full Preview** to check how it looks, then click **Save as Draft**, **Schedule**, or **Publish Now**.

---

## 4. Reviewing Contact Messages & Updating Details

- **Messages**: Open **Messages** to view volunteer, partnership, donation, and general enquiries, mark them as read/unread, or delete spam.
- **Settings**: Update phone, WhatsApp number, email, office address, working hours, social links, and the 4 animated homepage impact counters, then click **Save All Settings**.
